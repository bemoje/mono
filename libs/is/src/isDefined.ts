/**
 * Whether a value is not `undefined`, so `null` counts as defined. Narrows the type.
 */
export function isDefined<T>(value: T | undefined): value is T {
  return value !== undefined
}
