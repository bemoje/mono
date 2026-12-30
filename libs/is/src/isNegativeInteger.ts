/**
 * Checks if a given number is a negative integer. Zero counts as negative here.
 */
export function isNegativeInteger(int: unknown): boolean {
  return typeof int === 'number' && Number.isInteger(int) && int <= 0
}
