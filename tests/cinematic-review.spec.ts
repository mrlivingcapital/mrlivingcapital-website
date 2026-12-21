import { test, expect, type Page } from '@playwright/test'

const ORDER = [
  'founder-letter', 'architecture', 'investor-intelligence', 'intelligence-layers',
  'market-intelligence', 'decision-lab', 'corridors', 'mansionr', 'lets-talk', 'inquiry',
]
const PRODUCTION_ORDER = ['architecture', 'founder-letter', ...ORDER.slice(2)]

test.use({
  browserName: 'chromium',
  launchOptions: {
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined,
    args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu-sandbox'],
  },
})

async function open(page: Page, path: string) {
  await page.route(/http:\/\/127\.0\.0\.1:4199\/(?:\?.*)?$/, async (route) => {
    const response = await route.fetch()
    await route.fulfill({ response, body: (await response.text()).replace(' upgrade-insecure-requests;', '') })
  })
  await page.goto(path, { waitUntil: 'networkidle' })
  await page.waitForFunction(() => window.__SCENE_READY__ === true)
  const hash = new URL(path, 'http://127.0.0.1:4199').hash.slice(1)
  if (hash && hash !== 'lab') await expect(page.locator('.walkthrough')).toHaveAttribute('data-active-scene', hash)
}

async function waitScene(page: Page, id: string, aligned = false) {
  await expect(page.locator('.walkthrough')).toHaveAttribute('data-active-scene', id)
  await expect(page.locator(`[data-slide="${id}"]`)).toHaveAttribute('data-active', 'true')
  if (aligned) {
    await expect.poll(() => page.evaluate((scene) => {
      const root = document.querySelector<HTMLElement>('.walkthrough')!
      const target = document.getElementById(`scene-${scene}`)!
      return Math.abs(root.scrollTop - target.offsetTop)
    }, id), `Scene alignment: ${id}`).toBeLessThan(12)
  }
}

async function changeHash(page: Page, id: string, aligned = false) {
  await page.evaluate((scene) => { window.location.hash = scene }, id)
  await waitScene(page, id, aligned)
}

async function normalizedSceneText(page: Page, id: string) {
  if (id === 'mansionr') await expect(page.locator('.mansionr-stage')).toBeVisible()
  return ((await page.locator(`[data-slide="${id}"]`).textContent()) || '').replace(/\s+/g, ' ').trim()
}

function collectBrowserErrors(page: Page) {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()) })
  page.on('response', (response) => { if (response.status() === 404) errors.push(`404 ${response.url()}`) })
  return errors
}

async function frameDifference(page: Page, before: Buffer, after: Buffer) {
  return page.evaluate(async ({ first, second }) => {
    const decode = async (encoded: string) => {
      const image = new Image()
      image.src = `data:image/png;base64,${encoded}`
      await image.decode()
      const canvas = document.createElement('canvas')
      canvas.width = image.naturalWidth
      canvas.height = image.naturalHeight
      const context = canvas.getContext('2d')!
      context.drawImage(image, 0, 0)
      return context.getImageData(0, 0, canvas.width, canvas.height).data
    }
    const a = await decode(first)
    const b = await decode(second)
    if (a.length !== b.length) return { maxChannelDelta: 255, changedPixels: Math.max(a.length, b.length) }
    let maxChannelDelta = 0
    let changedPixels = 0
    for (let index = 0; index < a.length; index += 4) {
      let pixelChanged = false
      for (let channel = 0; channel < 3; channel += 1) {
        const delta = Math.abs(a[index + channel] - b[index + channel])
        if (delta > maxChannelDelta) maxChannelDelta = delta
        if (delta > 0) pixelChanged = true
      }
      if (pixelChanged) changedPixels += 1
    }
    return { maxChannelDelta, changedPixels }
  }, { first: before.toString('base64'), second: after.toString('base64') })
}

test('production enables the approved Founder-first renderer and preserves query options', async ({ page }) => {
  test.setTimeout(90000)
  await page.setViewportSize({ width: 1440, height: 900 })
  await open(page, '/?capture=1#architecture')
  await expect(page.locator('.walkthrough')).toHaveAttribute('data-cinematic-review', 'true')
  await expect(page.locator('[data-cinematic-canvas]')).toHaveCount(1)
  await expect(page.locator('.cinematic-transition-pulse')).toHaveCount(0)
  expect(await page.locator('.walk-slide').evaluateAll((nodes) => nodes.map((node) => node.getAttribute('data-slide')))).toEqual(ORDER)

  await open(page, '/?cinematic-review=1&capture=1')
  await expect(page.locator('.walkthrough')).toHaveAttribute('data-cinematic-review', 'true')
  await expect(page.locator('[data-cinematic-canvas]')).toHaveCount(1)
  await expect(page.locator('.walk-slide')).toHaveCount(10)
  expect(await page.locator('.walk-slide').evaluateAll((nodes) => nodes.map((node) => node.getAttribute('data-slide')))).toEqual(ORDER)
  await waitScene(page, 'founder-letter', true)
  await expect(page.getByRole('img', { name: 'Masoud, Founder of MR Living Capital' })).toBeVisible()
  await expect(page).toHaveURL(/#founder-letter$/)

  await page.getByRole('button', { name: 'Go to Introduction' }).click()
  await waitScene(page, 'architecture', true)
  await expect(page.locator('.cinematic-transition-pulse')).toHaveCount(0)
  await expect(page.locator('[data-cinematic-transition]')).toHaveCount(0)
  await page.getByRole('button', { name: 'Enter the intelligence' }).click()
  await waitScene(page, 'investor-intelligence', true)
  await expect(page.locator('[data-cinematic-transition]')).toHaveCount(0)
})

test('section changes use soft vertical reveals without flashes or clipping wipes', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await open(page, '/?cinematic-review=1&capture=1#founder-letter')
  await page.evaluate(() => {
    const target = window as unknown as { __REVEAL_TRANSITIONS__: string[][] }
    target.__REVEAL_TRANSITIONS__ = []
    document.addEventListener('transitionstart', (event) => {
      if ((event.target as Element).classList?.contains('reveal-item')) target.__REVEAL_TRANSITIONS__.push([(event as TransitionEvent).propertyName])
    })
  })
  await page.getByRole('button', { name: 'Go to Introduction' }).click()
  await waitScene(page, 'architecture', true)
  const reveal = page.locator('[data-slide="architecture"] .reveal-item').first()
  await expect(reveal).toHaveCSS('opacity', '1')
  await expect(reveal).toHaveCSS('clip-path', 'none')
  const transitionDurations = await reveal.evaluate((node) => getComputedStyle(node).transitionDuration)
  expect(transitionDurations).toContain('0.42s')
  const transitionProperties = await reveal.evaluate((node) => getComputedStyle(node).transitionProperty)
  expect(transitionProperties).toContain('opacity')
  expect(transitionProperties).toContain('transform')
  expect(transitionProperties).not.toContain('clip-path')
  const events = await page.evaluate(() => (window as unknown as { __REVEAL_TRANSITIONS__: string[][] }).__REVEAL_TRANSITIONS__)
  expect(events.some((properties) => properties.includes('opacity'))).toBe(true)
  expect(events.some((properties) => properties.includes('transform'))).toBe(true)
  await expect(page.locator('.cinematic-transition-pulse')).toHaveCount(0)
  await expect(page.locator('[data-cinematic-transition]')).toHaveCount(0)
})

test('all ten direct hashes resolve and every scene has identical production text', async ({ page }) => {
  test.setTimeout(180000)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 1440, height: 900 })
  const errors = collectBrowserErrors(page)
  const productionText: Record<string, string> = {}
  await open(page, '/?capture=1#architecture')
  for (const id of PRODUCTION_ORDER) {
    await changeHash(page, id)
    productionText[id] = await normalizedSceneText(page, id)
  }
  for (const id of ORDER) {
    await open(page, `/?cinematic-review=1&capture=1#${id}`)
    await waitScene(page, id, true)
    expect(await normalizedSceneText(page, id), `Scene text changed: ${id}`).toBe(productionText[id])
  }
  expect(errors).toEqual([])
})

test('native wheel scrolling updates active scenes without history spam or moving fixed controls', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await open(page, '/?cinematic-review=1&capture=1#founder-letter')
  const root = page.locator('.walkthrough')
  await expect(root).toHaveCSS('overflow-y', 'auto')
  expect(await root.evaluate((node) => node.scrollHeight >= node.clientHeight * 10)).toBe(true)
  const historyLength = await page.evaluate(() => history.length)
  await page.mouse.move(720, 450)
  await page.mouse.wheel(0, 720)
  await waitScene(page, 'architecture')
  expect(await root.evaluate((node) => node.scrollTop)).toBeGreaterThan(600)
  await expect(page).toHaveURL(/#architecture$/)
  expect(await page.evaluate(() => history.length)).toBe(historyLength)
  await expect(page.locator('.walk-header')).toHaveCSS('position', 'fixed')
  expect((await page.locator('.walk-header').boundingBox())?.y).toBe(0)

  await page.getByRole('button', { name: 'Go to Investment Decision Lab' }).click()
  await waitScene(page, 'decision-lab', true)
  expect(await page.evaluate(() => history.length)).toBe(historyLength + 1)
  await page.evaluate(() => history.back())
  await waitScene(page, 'architecture', true)
  await page.evaluate(() => history.forward())
  await waitScene(page, 'decision-lab', true)
})

test('keyboard, brand, progress, and menu navigation follow the new sequence', async ({ page }) => {
  test.setTimeout(90000)
  await page.setViewportSize({ width: 1440, height: 900 })
  await open(page, '/?cinematic-review=1&capture=1#founder-letter')
  await page.keyboard.press('PageDown')
  await waitScene(page, 'architecture')
  await page.keyboard.press('PageUp')
  await waitScene(page, 'founder-letter', true)
  await page.keyboard.press('ArrowDown')
  await expect.poll(() => page.locator('.walkthrough').evaluate((node) => node.scrollTop)).toBeGreaterThan(100)
  await page.keyboard.press('ArrowUp')
  await expect.poll(() => page.locator('.walkthrough').evaluate((node) => node.scrollTop)).toBe(0)
  await page.keyboard.press('ArrowRight')
  await waitScene(page, 'architecture', true)
  await page.keyboard.press('ArrowRight')
  await waitScene(page, 'investor-intelligence', true)
  await page.keyboard.press('End')
  await waitScene(page, 'inquiry', true)
  await page.keyboard.press('Home')
  await waitScene(page, 'founder-letter', true)
  await page.keyboard.press('End')
  await page.locator('.walk-brand').click()
  await waitScene(page, 'founder-letter', true)

  await page.setViewportSize({ width: 1024, height: 800 })
  await page.getByRole('button', { name: 'Open scene menu' }).click()
  const menu = page.getByRole('dialog', { name: 'Scene navigation' })
  await expect(menu).toBeVisible()
  await expect(page.getByRole('button', { name: 'Close scene menu' })).toBeFocused()
  await page.keyboard.press('Shift+Tab')
  await expect(menu.getByRole('link', { name: 'RESEARCH LIBRARY' })).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(menu).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Open scene menu' })).toBeFocused()
  await page.getByRole('button', { name: 'Open scene menu' }).click()
  await menu.getByRole('button', { name: /Why These Corridors/ }).click()
  await expect(menu).toHaveCount(0)
  await waitScene(page, 'corridors', true)
})

test('living district moves and Decision Lab resolves into corridor routes', async ({ page }) => {
  test.setTimeout(90000)
  await page.setViewportSize({ width: 1440, height: 900 })
  await open(page, '/?cinematic-review=1#architecture')
  const before = await page.evaluate(() => (window as unknown as { __DISTRICT_REVIEW__: () => { vehicleX: number; vehicles: number; cyclists: number; moving: boolean } }).__DISTRICT_REVIEW__())
  expect(before.vehicles).toBe(11)
  expect(before.cyclists).toBe(2)
  expect(before.moving).toBe(true)
  await page.waitForFunction((vehicleX) => {
    const current = (window as unknown as { __DISTRICT_REVIEW__: () => { vehicleX: number } }).__DISTRICT_REVIEW__().vehicleX
    return Math.abs(current - vehicleX) > 0.05
  }, before.vehicleX, { timeout: 15000 })

  await open(page, '/?cinematic-review=1&capture=1#decision-lab')
  const yieldBefore = await page.locator('.result-primary > strong').textContent()
  await page.getByRole('button', { name: 'Stress', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Stress', exact: true })).toHaveAttribute('aria-pressed', 'true')
  expect(await page.locator('.result-primary > strong').textContent()).not.toBe(yieldBefore)
  await page.getByRole('button', { name: 'Show formulas & limitations' }).click()
  await expect(page.locator('.formula-panel')).toBeVisible()
  await page.keyboard.press('ArrowRight')
  await waitScene(page, 'corridors', true)
  await expect(page.locator('[data-cinematic-transition]')).toHaveCount(0)
  await expect(page.locator('canvas[data-cinematic-globe="true"]')).toBeVisible()
})

test('globe drag updates rotation and retains inertia after release', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await open(page, '/?cinematic-review=1#corridors')
  const globe = page.locator('canvas[data-cinematic-globe="true"]')
  await expect(globe).toBeVisible()
  const before = await page.evaluate(() => (window as unknown as { __GLOBE_REVIEW__: () => { rotation: number } }).__GLOBE_REVIEW__().rotation)
  const bounds = await globe.boundingBox()
  if (!bounds) throw new Error('Globe bounds unavailable')
  const x = bounds.x + bounds.width * 0.5
  const y = bounds.y + bounds.height * 0.5
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + 90, y, { steps: 6 })
  await page.mouse.up()
  const released = await page.evaluate(() => (window as unknown as { __GLOBE_REVIEW__: () => { rotation: number; velocity: number; dragging: boolean } }).__GLOBE_REVIEW__())
  expect(released.rotation - before).toBeGreaterThan(30)
  expect(released.dragging).toBe(false)
  expect(Math.abs(released.velocity)).toBeGreaterThan(0.01)
  await page.waitForFunction((rotation) => {
    const current = (window as unknown as { __GLOBE_REVIEW__: () => { rotation: number } }).__GLOBE_REVIEW__().rotation
    return Math.abs(current - rotation) > 0.01
  }, released.rotation, { timeout: 5000 })
})

test('metropolis options keep shareable URLs, valid instances, stable frames, and mobile layout', async ({ page }) => {
  test.setTimeout(120000)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 1440, height: 900 })
  const errors = collectBrowserErrors(page)
  await open(page, '/?cinematic-review=1&capture=1&metropolis=aurora#architecture')
  await expect(page.getByRole('button', { name: 'A — Aurora Metropolis' })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('.walkthrough')).toHaveAttribute('data-metropolis', 'aurora')
  expect(await page.evaluate(() => window.__CITY_METRICS__().landmarks)).toBe(49)
  expect(await page.evaluate(() => window.__CITY_METRICS__().drawCalls)).toBeGreaterThan(100)
  expect(await page.evaluate(() => (window as unknown as { __METROPOLIS_REVIEW__: () => { present: boolean; meshes: { count: number; firstTransform: number[] }[] } }).__METROPOLIS_REVIEW__().meshes[0].count)).toBe(36)
  const city = page.locator('[data-cinematic-canvas] canvas')
  const auroraFrame = await city.screenshot()
  await page.waitForTimeout(250)
  const settledAuroraFrame = await city.screenshot()
  expect((await frameDifference(page, auroraFrame, settledAuroraFrame)).maxChannelDelta).toBeLessThanOrEqual(1)

  await page.getByRole('button', { name: 'B — Neo Oasis' }).click()
  await expect(page).toHaveURL(/metropolis=oasis/)
  await expect(page.locator('.walkthrough')).toHaveAttribute('data-metropolis', 'oasis')
  await expect(page.getByRole('button', { name: 'B — Neo Oasis' })).toHaveAttribute('aria-pressed', 'true')
  await expect.poll(() => page.evaluate(() => (window as unknown as { __METROPOLIS_REVIEW__?: () => { meshes: { count: number }[] } }).__METROPOLIS_REVIEW__?.().meshes[0].count)).toBe(108)
  const oasisFrame = await city.screenshot()
  expect((await frameDifference(page, auroraFrame, oasisFrame)).maxChannelDelta).toBeGreaterThan(1)
  await page.getByRole('button', { name: 'A — Aurora Metropolis' }).click()
  await expect(page).toHaveURL(/metropolis=aurora/)

  await page.setViewportSize({ width: 402, height: 874 })
  await open(page, '/?cinematic-review=1&capture=1&metropolis=oasis#architecture')
  await expect(page.getByRole('button', { name: 'B — Neo Oasis' })).toHaveAttribute('aria-pressed', 'true')
  expect(await page.evaluate(() => window.__CITY_METRICS__().landmarks)).toBe(33)
  await expect.poll(() => page.evaluate(() => (window as unknown as { __METROPOLIS_REVIEW__?: () => { meshes: { count: number }[] } }).__METROPOLIS_REVIEW__?.().meshes[0].count)).toBe(60)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true)
  expect(await page.locator('.walkthrough').evaluate((node) => node.scrollWidth <= node.clientWidth + 1)).toBe(true)
  const selector = await page.locator('[data-metropolis-switch]').boundingBox()
  const cta = await page.getByRole('button', { name: 'Enter the intelligence' }).boundingBox()
  expect(selector).not.toBeNull()
  expect(cta).not.toBeNull()
  expect(selector!.x).toBeGreaterThanOrEqual(0)
  expect(selector!.x + selector!.width).toBeLessThanOrEqual(402)
  expect(selector!.y).toBeGreaterThan(cta!.y + cta!.height)
  expect(errors).toEqual([])
})

test('metro completes its architecture pass and restarts on scene re-entry', async ({ page }) => {
  test.setTimeout(120000)
  const errors = collectBrowserErrors(page)
  await page.setViewportSize({ width: 960, height: 600 })
  await open(page, '/?cinematic-review=1&metropolis=aurora#architecture')
  await page.waitForFunction(() => {
    const state = (window as unknown as { __DISTRICT_REVIEW__: () => { metroEntries: number; metroX: number } }).__DISTRICT_REVIEW__()
    return state.metroEntries === 1 && state.metroX === 45
  }, undefined, { timeout: 35000 })
  await changeHash(page, 'investor-intelligence')
  await page.waitForTimeout(1200)
  await changeHash(page, 'architecture')
  await page.waitForFunction(() => {
    const state = (window as unknown as { __DISTRICT_REVIEW__: () => { metroEntries: number; metroX: number } }).__DISTRICT_REVIEW__()
    return state.metroEntries === 2 && state.metroX < 45
  }, undefined, { timeout: 25000 })
  await page.waitForFunction(() => (window as unknown as { __DISTRICT_REVIEW__: () => { metroX: number } }).__DISTRICT_REVIEW__().metroX === 45, undefined, { timeout: 25000 })
  expect(await page.evaluate(() => (window as unknown as { __DISTRICT_REVIEW__: () => { metroEntries: number } }).__DISTRICT_REVIEW__().metroEntries)).toBe(2)
  expect(errors).toEqual([])
})

test('MansionR auto-assembles while native scrolling remains unrestricted in both directions', async ({ page }) => {
  test.setTimeout(90000)
  const errors = collectBrowserErrors(page)
  await page.setViewportSize({ width: 1440, height: 900 })
  await open(page, '/?cinematic-review=1#mansionr')
  await expect(page.locator('.mansionr-stage canvas')).toBeVisible()
  const root = page.locator('.walkthrough')
  await page.mouse.move(760, 480)
  await page.mouse.wheel(0, 860)
  await waitScene(page, 'lets-talk')
  expect(await root.evaluate((node) => node.scrollTop)).toBeGreaterThan(500)
  await page.mouse.wheel(0, -860)
  await waitScene(page, 'mansionr')
  await expect(page.locator('[data-slide="mansionr"]')).toHaveAttribute('data-assembly', '1', { timeout: 20000 })
  await expect(page.locator('.mansionr-progress')).toContainText('AUTOMATIC ASSEMBLY')
  expect(errors).toEqual([])
})

test('MansionR mobile touch scrolling remains native over the assembled model', async ({ page }) => {
  test.setTimeout(90000)
  const errors = collectBrowserErrors(page)
  await page.setViewportSize({ width: 440, height: 956 })
  await open(page, '/?cinematic-review=1#mansionr')
  await expect(page.locator('.mansionr-stage canvas')).toBeVisible()
  await expect(page.locator('[data-slide="mansionr"]')).toHaveAttribute('data-assembly', '1', { timeout: 25000 })
  const cdp = await page.context().newCDPSession(page)
  const swipe = async (fromY: number, toY: number) => {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 205, y: fromY }] })
    for (let step = 1; step <= 8; step += 1) {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 205, y: fromY + (toY - fromY) * step / 8 }] })
      await page.waitForTimeout(35)
    }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  }
  const beforeForward = await page.locator('.walkthrough').evaluate((node) => node.scrollTop)
  await swipe(560, 350)
  await expect.poll(() => page.locator('.walkthrough').evaluate((node) => node.scrollTop)).toBeGreaterThan(beforeForward + 50)
  await page.evaluate(() => {
    const root = document.querySelector<HTMLElement>('.walkthrough')!
    root.scrollTo({ top: document.getElementById('scene-mansionr')!.offsetTop, behavior: 'auto' })
  })
  await waitScene(page, 'mansionr', true)
  await expect(page.locator('[data-slide="mansionr"]')).toHaveAttribute('data-assembly', '1', { timeout: 20000 })
  const beforeBackward = await page.locator('.walkthrough').evaluate((node) => node.scrollTop)
  await swipe(350, 560)
  await expect.poll(() => page.locator('.walkthrough').evaluate((node) => node.scrollTop)).toBeLessThan(beforeBackward - 50)
  expect(errors).toEqual([])
})

test('reduced motion renders pixel-stable city and globe frames without light overlays', async ({ page }) => {
  test.setTimeout(90000)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 1440, height: 900 })
  await open(page, '/?cinematic-review=1#corridors')
  const globe = page.locator('canvas[data-cinematic-globe="true"]')
  await expect(globe).toBeVisible()
  const state = await page.evaluate(() => (window as unknown as { __GLOBE_REVIEW__: () => { composed: boolean } }).__GLOBE_REVIEW__())
  expect(state.composed).toBe(true)
  const first = await globe.screenshot()
  await page.waitForTimeout(250)
  expect((await globe.screenshot()).equals(first)).toBe(true)
  await expect(page.locator('.cinematic-transition-pulse')).toBeHidden()

  await open(page, '/?cinematic-review=1#architecture')
  await waitScene(page, 'architecture', true)
  const district = await page.evaluate(() => (window as unknown as { __DISTRICT_REVIEW__: () => { moving: boolean } }).__DISTRICT_REVIEW__())
  expect(district.moving).toBe(false)
  await page.waitForFunction(() => window.__CITY_METRICS__().drawCalls > 100)
  const city = page.locator('[data-cinematic-canvas] canvas')
  const composedCity = await city.screenshot()
  await page.waitForTimeout(250)
  const settledCity = await city.screenshot()
  expect((await frameDifference(page, composedCity, settledCity)).maxChannelDelta).toBeLessThanOrEqual(1)
  await page.getByRole('button', { name: 'Enter the intelligence' }).click()
  await waitScene(page, 'investor-intelligence', true)
  await expect(page.locator('[data-cinematic-transition]')).toHaveCount(0)
})

test('mobile touch scrolling is native and all key widths stay within the viewport', async ({ page }) => {
  test.setTimeout(150000)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const errors = collectBrowserErrors(page)
  await page.setViewportSize({ width: 402, height: 874 })
  await open(page, '/?cinematic-review=1&capture=1#founder-letter')
  const client = await page.context().newCDPSession(page)
  await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 370, y: 720 }] })
  for (let step = 1; step <= 8; step += 1) {
    await client.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 370, y: 720 - step * 62 }] })
    await page.waitForTimeout(20)
  }
  await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await expect.poll(() => page.locator('.walkthrough').evaluate((node) => node.scrollTop)).toBeGreaterThan(250)
  await expect(page.locator('.walkthrough')).not.toHaveAttribute('data-active-scene', 'founder-letter')
  await open(page, '/?cinematic-review=1&capture=1&responsive=1#architecture')

  for (const width of [375, 402, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: width < 768 ? 874 : 900 })
    for (const id of ['founder-letter', 'architecture', 'decision-lab', 'corridors', 'inquiry']) {
      await changeHash(page, id, true)
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `Document overflow at ${width} / ${id}`).toBe(true)
      expect(await page.locator('.walkthrough').evaluate((node) => node.scrollWidth <= node.clientWidth + 1), `Scene overflow at ${width} / ${id}`).toBe(true)
    }
  }
  await expect(page.locator('canvas[data-cinematic-globe="true"]')).toHaveCount(1)
  expect(errors).toEqual([])
})

test('iPhone 16 Pro Max keeps all ten scenes readable with Neo Oasis and private contact paths', async ({ page }) => {
  test.setTimeout(120000)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 440, height: 956 })
  const errors = collectBrowserErrors(page)
  await open(page, '/?cinematic-review=1&capture=1#founder-letter')
  for (const id of ORDER) {
    await changeHash(page, id, true)
    const scene = page.locator(`[data-slide="${id}"]`)
    await expect(scene).toBeVisible()
    await expect(scene.locator('h1, h2').first()).toBeVisible()
    expect(((await scene.textContent()) || '').replace(/\s+/g, ' ').trim().length).toBeGreaterThan(20)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true)
    expect(await page.locator('.walkthrough').evaluate((node) => node.scrollWidth <= node.clientWidth + 1)).toBe(true)
    expect(await scene.evaluate((node) => node.scrollWidth <= node.clientWidth + 1)).toBe(true)
    if (id === 'architecture') await expect(page.getByRole('button', { name: 'B — Neo Oasis' })).toHaveAttribute('aria-pressed', 'true')
    if (id === 'market-intelligence') {
      await expect(scene.locator('.ledger-topline')).toContainText('MARKET LEDGER / NOVEMBER 2026')
      await expect(scene.locator('.ledger-row').nth(0)).toContainText('AED 31.6B')
      await expect(scene.locator('.ledger-row').nth(1)).toContainText('10,423')
      await expect(scene.locator('.ledger-row').nth(2)).toContainText('AED 3.03M')
      await expect(scene.locator('.ledger-note')).toContainText('not a home-price index')
      await expect(scene.locator('.ledger-topline a')).toHaveAttribute('href', 'https://www.dubaihaus.com/en/blog/dubai-property-market')
      expect(await scene.textContent()).not.toMatch(/419\.9|112,850|inherited editorial|pre-publication/)
    }
    if (id === 'mansionr') await expect(page.locator('.mansionr-progress')).toContainText('COMPOSED STATIC FRAME')
    if (id === 'inquiry') {
      await expect(page.locator('.direct-contact')).toContainText('Private inquiry form')
      expect(await scene.textContent()).not.toMatch(/Masoud@mrlivingcapital\.com|971585899112/i)
    }
  }
  expect(errors).toEqual([])
})

test('form validation stays local and all four social destinations remain unchanged', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  let submissions = 0
  await page.route('https://formspree.io/**', async (route) => {
    submissions += 1
    await route.abort()
  })
  await open(page, '/?cinematic-review=1&capture=1#inquiry')
  await page.getByRole('button', { name: 'SUBMIT PRIVATE INQUIRY' }).click()
  expect(await page.locator('.contact-form :invalid').count()).toBeGreaterThanOrEqual(3)
  await expect(page.locator('.contact-success')).toHaveCount(0)
  expect(submissions).toBe(0)
  const expected = [
    ['whatsapp', 'https://wa.me/mrlivingcapital'],
    ['linkedin', 'https://www.linkedin.com/in/mrlivingcapital/'],
    ['telegram', 'https://t.me/mrlivingcapital'],
    ['instagram', 'https://instagram.com/mrlivingcapital'],
  ] as const
  const links = page.locator('.walkthrough-social-rail a')
  await expect(links).toHaveCount(4)
  for (let index = 0; index < expected.length; index += 1) {
    await expect(links.nth(index)).toHaveAttribute('data-network', expected[index][0])
    await expect(links.nth(index)).toHaveAttribute('href', expected[index][1])
    await expect(links.nth(index)).toHaveAttribute('rel', /noopener/)
  }
})
