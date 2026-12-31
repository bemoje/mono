/**
 * The multiple of `nearest` that is closest to the number, a half rounding up. A fraction can leave a floating-point
 * error, and `NaN` or a `nearest` of 0 gives `NaN`.
 */
export function roundToNearest(number: number, nearest: number = 1): number {
  return Math.round(number / nearest) * nearest
}
