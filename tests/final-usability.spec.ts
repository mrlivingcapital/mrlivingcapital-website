import { expect, test } from '@playwright/test'

test('section 4 wheel input advances to section 5', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/#intelligence-layers', { waitUntil: 'domcontentloaded' })
  await page.waitForFunction(() => window.__SCENE_READY__ === true)
  await page.mouse.move(720, 450)
  await page.mouse.wheel(0, 700)
  await expect(page.locator('.walkthrough')).toHaveAttribute('data-active-scene', 'market-intelligence')
  await expect.poll(() => page.locator('.walkthrough').evaluate(node => node.scrollTop)).toBeGreaterThan(2700)
})

test('large laptop diagram and label remain inside the viewport', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/#intelligence-layers', { waitUntil: 'domcontentloaded' })
  await page.waitForFunction(() => window.__SCENE_READY__ === true)
  const layout = page.locator('.command-layout')
  await expect(layout).toHaveCSS('overflow', 'visible')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true)
  const label = await page.locator('.command-heading > span').boundingBox()
  expect(label!.x).toBeGreaterThanOrEqual(0)
  expect(label!.x + label!.width).toBeLessThanOrEqual(1440)
  for (const node of await page.locator('.command-node').all()) {
    const box = await node.boundingBox()
    expect(box!.x).toBeGreaterThanOrEqual(0)
    expect(box!.x + box!.width).toBeLessThanOrEqual(1440)
    expect(box!.y).toBeGreaterThanOrEqual(0)
    expect(box!.y + box!.height).toBeLessThanOrEqual(900)
  }
})


const blogOrder = [
  'dubai-q1-2026-market-brief.html',
  'cash-buyer-market-analysis-2026.html',
  'london-investors-dubai-capital-shift-2026.html',
  'toronto-vs-dubai-property-comparison-2026.html',
  'balkans-dubai-investment-guide-2026.html',
  'farsi-diaspora-dubai-investment-guide-2026.html',
  'uae-golden-visa-real-estate-2026-guide.html',
  'dubai-mortgage-non-residents-2026-guide.html',
  'dubai-abu-dhabi-rak-three-emirates-comparison-2026.html',
  'ras-al-khaimah-real-estate-yield-play-2026.html',
]
const corridorOrder = ['dubai', 'abu-dhabi', 'ras-al-khaimah', 'business-bay', 'difc', 'dubai-creek-harbour', 'dubai-marina', 'dubai-south', 'jvc']

for (const [index, slug] of blogOrder.entries()) {
  test(`blog navigation works for ${slug}`, async ({ page }) => {
    await page.goto(`/blog/${slug}`, { waitUntil: 'domcontentloaded' })
    const nav = page.locator('.mrlc-page-nav')
    await expect(nav.getByRole('link', { name: 'Back', exact: true })).toHaveAttribute('href', index === 0 ? '/blog/' : `/blog/${blogOrder[index - 1]}`)
    await expect(nav.getByRole('link', { name: 'Main website', exact: true })).toHaveAttribute('href', '/')
    await expect(nav.getByRole('link', { name: 'Next', exact: true })).toHaveAttribute('href', index === blogOrder.length - 1 ? '/blog/' : `/blog/${blogOrder[index + 1]}`)
  })
}

for (const [index, slug] of corridorOrder.entries()) {
  test(`corridor navigation works for ${slug}`, async ({ page }) => {
    await page.goto(`/corridors/${slug}/`, { waitUntil: 'domcontentloaded' })
    const nav = page.locator('.mrlc-page-nav')
    await expect(nav.getByRole('link', { name: 'Back', exact: true })).toHaveAttribute('href', index === 0 ? '/corridors/' : `/corridors/${corridorOrder[index - 1]}/`)
    await expect(nav.getByRole('link', { name: 'Main website', exact: true })).toHaveAttribute('href', '/')
    await expect(nav.getByRole('link', { name: 'Next', exact: true })).toHaveAttribute('href', index === corridorOrder.length - 1 ? '/corridors/' : `/corridors/${corridorOrder[index + 1]}/`)
  })
}

test('both index pages expose navigation', async ({ page }) => {
  for (const path of ['/blog/', '/corridors/']) {
    await page.goto(path, { waitUntil: 'domcontentloaded' })
    const nav = page.locator('.mrlc-page-nav')
    await expect(nav.getByRole('link', { name: 'Back', exact: true })).toHaveAttribute('href', '/')
    await expect(nav.getByRole('link', { name: 'Main website', exact: true })).toHaveAttribute('href', '/')
    await expect(nav.getByRole('link', { name: 'Next', exact: true })).toBeVisible()
  }
})
