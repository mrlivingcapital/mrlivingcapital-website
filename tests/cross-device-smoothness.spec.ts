import { expect, test, type Page } from '@playwright/test'

async function openScene(page: Page, hash = 'corridors') {
  await page.route(/http:\/\/127\.0\.0\.1:4199\/(?:\?.*)?$/, async route => {
    const response = await route.fetch()
    await route.fulfill({ response, body: (await response.text()).replace(' upgrade-insecure-requests;', '') })
  })
  await page.goto(`/?capture=1#${hash}`, { waitUntil: 'networkidle' })
  await page.waitForFunction(() => window.__SCENE_READY__ === true)
}

for (const viewport of [
  { width: 320, height: 700 },
  { width: 375, height: 812 },
  { width: 390, height: 844 },
  { width: 402, height: 874 },
  { width: 440, height: 956 },
  { width: 768, height: 1024 },
  { width: 820, height: 1180 },
  { width: 1024, height: 768 },
  { width: 1280, height: 800 },
  { width: 1440, height: 900 },
  { width: 1920, height: 1080 },
]) {
  test(`horizontal input cannot drift at ${viewport.width}x${viewport.height}`, async ({ page }) => {
    await page.setViewportSize(viewport)
    await openScene(page)
    const root = page.locator('.walkthrough')
    await expect(root).toHaveCSS('overscroll-behavior-x', 'none')
    await page.mouse.move(viewport.width / 2, viewport.height / 2)
    await page.mouse.wheel(600, 0)
    await expect.poll(() => root.evaluate(node => node.scrollLeft)).toBe(0)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true)
    expect(await root.evaluate(node => node.scrollWidth <= node.clientWidth + 1)).toBe(true)
  })
}

test('sideways touch does not change scenes or scrollLeft', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'Native CDP touch sequence')
  await page.setViewportSize({ width: 390, height: 844 })
  await openScene(page, 'corridors')
  const root = page.locator('.walkthrough')
  const client = await page.context().newCDPSession(page)
  await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 320, y: 420 }] })
  for (let step = 1; step <= 6; step += 1) {
    await client.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 320 - step * 35, y: 420 }] })
  }
  await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await expect(root).toHaveAttribute('data-active-scene', 'corridors')
  await expect.poll(() => root.evaluate(node => node.scrollLeft)).toBe(0)
})

test('iPad orientation change preserves alignment and zero horizontal overflow', async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 1024 })
  await openScene(page, 'decision-lab')
  await page.setViewportSize({ width: 1024, height: 768 })
  await expect.poll(() => page.evaluate(() => {
    const root = document.querySelector<HTMLElement>('.walkthrough')!
    const target = document.getElementById('scene-decision-lab')!
    return Math.abs(root.scrollTop - target.offsetTop)
  })).toBeLessThan(12)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true)
})
