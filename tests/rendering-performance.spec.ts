import { expect, test } from '@playwright/test'
import fs from 'node:fs'

test('architecture navigation has no sustained renderer stall', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'Long Task API comparison is Chromium-only')
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/#architecture', { waitUntil: 'networkidle' })
  await page.waitForFunction(() => window.__SCENE_READY__ === true)
  const result = await page.evaluate(async () => {
    const longTasks: number[] = []
    const observer = new PerformanceObserver(list => {
      list.getEntries().forEach(entry => longTasks.push(entry.duration))
    })
    observer.observe({ entryTypes: ['longtask'] })
    const intervals: number[] = []
    let previous = performance.now()
    const started = previous
    await new Promise<void>(resolve => {
      const frame = (now: number) => {
        intervals.push(now - previous)
        previous = now
        if (now - started >= 3000) resolve()
        else requestAnimationFrame(frame)
      }
      requestAnimationFrame(frame)
    })
    observer.disconnect()
    intervals.sort((a, b) => a - b)
    return {
      p95: intervals[Math.floor(intervals.length * 0.95)] ?? 0,
      longTasks,
      dpr: window.__CITY_METRICS__().dpr,
      moving: window.__DISTRICT_REVIEW__().moving,
    }
  })
  fs.mkdirSync('test-results/performance', { recursive: true })
  fs.writeFileSync('test-results/performance/architecture.json', JSON.stringify(result, null, 2))
  expect(result.dpr).toBeLessThanOrEqual(1.5)
  expect(Math.max(0, ...result.longTasks)).toBeLessThan(500)
  expect(result.moving).toBe(true)
})
