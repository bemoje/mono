/**
 * The multiple of `nearest` that is closest to the number, a half rounding up. Nothing is checked: neither has to be
 * whole, a fraction can leave a floating-point error, and `NaN` or a `nearest` of 0 gives `NaN`.
 * @example
 * roundToNearest(111, 1) //=> 111
 * roundToNearest(111, 10) //=> 110
 * roundToNearest(111, 100) //=> 100
 * roundToNearest(111, 1000) //=> 0
 * roundToNearest(13, 3) //=> 12
 */
export function roundToNearest(number: number, nearest = 1): number {
  return Math.round(number / nearest) * nearest
}
