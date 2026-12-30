/**
 * Round a given number with a given precision and rounding function.
 * Shifts with exponential notation to avoid floating-point issues. A finite number gives a finite number: one that the
 * shift or the result would make too large for a number comes back as it is.
 */
export function roundWith(
  /** One that is not finite gives `NaN`. */
  number: number,
  /** The number of decimal places to keep. */
  precision: number,
  round: (n: number) => number = Math.round
): number {
  const shifted = shiftDecimalPoint(number, precision)
  const rounded = shiftDecimalPoint(round(shifted), -precision)
  return isInfinite(shifted) || isInfinite(rounded) ? number : rounded
}

// `NaN` for a number that is not finite, `Infinity` or `-Infinity` for a result
// that is too large for a number
function shiftDecimalPoint(number: number, places: number): number {
  const [digits, exponent = '0'] = String(number).split('e')
  return Number(`${digits}e${Number(exponent) + places}`)
}

function isInfinite(number: number): boolean {
  return Math.abs(number) === Infinity
}
