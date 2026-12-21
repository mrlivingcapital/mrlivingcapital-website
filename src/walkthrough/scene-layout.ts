export function activeSceneIndex(
  offsets: readonly number[],
  scrollTop: number,
  viewportHeight: number,
): number {
  if (offsets.length === 0) return 0
  const probe = scrollTop + viewportHeight * 0.5
  let index = 0
  offsets.forEach((offset, candidate) => {
    if (offset <= probe) index = candidate
  })
  return Math.max(0, Math.min(offsets.length - 1, index))
}
