/**
 * The index of the first value the predicate holds for, or `-1`. Reads no further once it is found.
 */
export function findIndexInIterable<T>(
  iterable: Iterable<T>,
  predicate: (value: T, index: number) => boolean
): number {
  let index = 0
  for (const value of iterable) {
    if (predicate(value, index)) {
      return index
    }
    index++
  }
  return -1
}
