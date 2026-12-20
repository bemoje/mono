/**
 * Whether the predicate holds for any value; `false` for none at all.
 */
export function someInIterable<T>(
  iterable: Iterable<T>,
  predicate: (value: T, index: number) => boolean
): boolean {
  let index = 0
  for (const value of iterable) {
    if (predicate(value, index++)) {
      return true
    }
  }
  return false
}
