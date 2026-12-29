/**
 * Round a given number with a given precision and rounding function.
 * Shifts with exponential notation to avoid floating-point issues. A finite number gives a finite number: one that the
 * shift or the result would make too large for a number comes back as it is.
 * @param number the number to round; one that is not finite gives `NaN`.
 * @param precision the number of decimal points.
 * @param round the rounding function to use.
 * @returns The rounded number.
 * @example
 * roundWith(1.2345, 2);
 * //=> 1.23
 * roundWith(1.2345, 2, Math.ceil);
 * //=> 1.24
 */
export function roundWith(number: number, precision: number, round: (n: number) => number = Math.round): number {
  const shifted = shiftDecimalPoint(number, precision)
  const rounded = shiftDecimalPoint(round(shifted), -precision)
  return isInfinite(shifted) || isInfinite(rounded) ? number : rounded
}

/** `NaN` for a number that is not finite, `Infinity` or `-Infinity` for a result that is too large for a number. */
function shiftDecimalPoint(number: number, places: number): number {
  const [digits, exponent = '0'] = String(number).split('e')
  return Number(`${digits}e${Number(exponent) + places}`)
}

function isInfinite(number: number): boolean {
  return Math.abs(number) === Infinity
}
