/**
 * Every index the predicate holds for, lazily.
 */
export function* findIndicesInIterable<T>(
  iterable: Iterable<T>,
  predicate: (value: T, index: number) => boolean
): IteratorObject<number, undefined> {
  let index = 0
  for (const value of iterable) {
    if (predicate(value, index)) {
      yield index
    }
    index++
  }
}
