/**
 * Maps each value, lazily.
 */
export function* mapIterable<T, R>(
  iterable: Iterable<T>,
  mapper: (value: T, index: number) => R
): IterableIterator<R> {
  let index = 0
  for (const value of iterable) {
    yield mapper(value, index++)
  }
}
