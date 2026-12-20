/**
 * Whether the predicate holds for every value; `true` for none at all.
 */
export function everyInIterable<T>(
  iterable: Iterable<T>,
  predicate: (value: T, index: number) => boolean
): boolean {
  let index = 0
  for (const value of iterable) {
    if (!predicate(value, index++)) {
      return false
    }
  }
  return true
}
