/**
 * Checks if the provided value is an object (null, arrays and functions not included).
 */
export function isObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}
