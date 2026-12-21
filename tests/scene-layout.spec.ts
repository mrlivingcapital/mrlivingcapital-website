import { expect, test } from '@playwright/test'
import { activeSceneIndex } from '../src/walkthrough/scene-layout'

test('selects the scene crossing the viewport midpoint', () => {
  const offsets = [0, 900, 1800, 2700]
  expect(activeSceneIndex(offsets, 0, 900)).toBe(0)
  expect(activeSceneIndex(offsets, 449, 900)).toBe(0)
  expect(activeSceneIndex(offsets, 450, 900)).toBe(1)
  expect(activeSceneIndex(offsets, 2200, 900)).toBe(2)
})

test('clamps empty and out-of-range measurements', () => {
  expect(activeSceneIndex([], 100, 900)).toBe(0)
  expect(activeSceneIndex([0, 900], -50, 900)).toBe(0)
  expect(activeSceneIndex([0, 900], 5000, 900)).toBe(1)
})
