/**
 * Whether a number is an odd integer. A fraction is not, nor is `NaN` or `Infinity`.
 */
export function isOdd(n: number): boolean {
  return Math.abs(n % 2) === 1
}
