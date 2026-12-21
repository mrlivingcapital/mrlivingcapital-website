export function supportsCinematicReview(isProduction: boolean, search: string): boolean {
  return isProduction || new URLSearchParams(search).get('cinematic-review') === '1'
}
