import { expect, test } from '@playwright/test'
import { supportsCinematicReview } from '../src/lib/renderer-mode'

test('development keeps cinematic review opt-in', () => {
  expect(supportsCinematicReview(false, '')).toBe(false)
  expect(supportsCinematicReview(false, '?capture=1')).toBe(false)
  expect(supportsCinematicReview(false, '?cinematic-review=1&capture=1')).toBe(true)
})

test('production always enables the approved renderer', () => {
  expect(supportsCinematicReview(true, '')).toBe(true)
  expect(supportsCinematicReview(true, '?capture=1')).toBe(true)
})
