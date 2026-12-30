/**
 * Checks if the provided value is an object type (arrays included, null and functions not).
 * @template T - The type of the value to check.
 * @param value The value to check.
 * @returns A boolean indicating whether the provided value is an object type.
 */
export function isObjectType(value: unknown): value is object {
  return value !== null && typeof value === 'object'
}
