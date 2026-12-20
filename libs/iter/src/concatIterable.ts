import concat from 'iter-tools/methods/concat'

/**
 * The values of each, one after another, lazily.
 */
export function concatIterable<T>(...iterables: Iterable<T>[]): IterableIterator<T> {
  return concat(...iterables)[Symbol.iterator]()
}
