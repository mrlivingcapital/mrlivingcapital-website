const MIN_DPR = 0.75

export function initialRenderDpr(deviceDpr: number, coarsePointer: boolean): number {
  const initialCap = coarsePointer ? 1.25 : 1
  return Math.max(MIN_DPR, Math.min(deviceDpr || 1, initialCap))
}

export function adaptRenderDpr(current: number, factor: number, coarsePointer: boolean): number {
  const cap = coarsePointer ? 1.25 : 1.5
  const proposed = Math.round(Math.max(MIN_DPR, Math.min(cap, MIN_DPR + factor * 0.5)) * 20) / 20
  return Math.abs(proposed - current) >= 0.1 ? proposed : current
}
