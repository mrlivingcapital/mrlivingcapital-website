import { expect, test } from '@playwright/test'
import { adaptRenderDpr, initialRenderDpr } from '../src/walkthrough/render-quality'

test('initial DPR is bounded for high-density devices', () => {
  expect(initialRenderDpr(3, true)).toBe(1.25)
  expect(initialRenderDpr(2, false)).toBe(1)
  expect(initialRenderDpr(1, false)).toBe(1)
})

test('adaptive DPR is bounded and hysteretic', () => {
  expect(adaptRenderDpr(1.25, 1, true)).toBe(1.25)
  expect(adaptRenderDpr(1.25, 0, true)).toBe(0.75)
  expect(adaptRenderDpr(1.25, 0.98, true)).toBe(1.25)
  expect(adaptRenderDpr(1.25, 0, false)).toBe(0.75)
})
