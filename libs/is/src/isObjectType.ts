/**
 * Checks if the provided value is an object type (arrays included, null and functions not).
 */
export function isObjectType(value: unknown): value is object {
  return value !== null && typeof value === 'object'
}
