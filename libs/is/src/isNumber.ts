/**
 * Checks if the provided value is `typeof 'number'`
 */
export function isNumber(number: unknown): number is number {
  return typeof number === 'number'
}
