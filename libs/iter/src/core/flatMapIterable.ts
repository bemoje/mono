import flatMap from 'iter-tools/methods/flat-map'

/**
 * Maps each value to several and gives them one after another, lazily.
 */
export function flatMapIterable<T, R>(
  iterable: Iterable<T>,
  mapper: (value: T, index: number) => Iterable<R>
): IterableIterator<R> {
  return flatMap(mapper, iterable)[Symbol.iterator]()
}
