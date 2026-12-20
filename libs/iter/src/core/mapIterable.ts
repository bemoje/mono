import map from 'iter-tools/methods/map'

/**
 * Maps each value, lazily.
 */
export function mapIterable<T, R>(
  iterable: Iterable<T>,
  mapper: (value: T, index: number) => R
): IterableIterator<R> {
  return map(mapper, iterable)[Symbol.iterator]()
}
