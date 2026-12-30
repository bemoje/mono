/**
 * Checks if a given number is a positive integer. Zero counts as positive here.
 */
export function isPositiveInteger(int: unknown): boolean {
  return typeof int === 'number' && Number.isInteger(int) && int >= 0
}
