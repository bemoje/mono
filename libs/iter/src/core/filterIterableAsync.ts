import asyncFilter from 'iter-tools/methods/async-filter'

/**
 * Keeps the values the predicate holds for, lazily, one at a time as they are asked for.
 */
export function filterIterableAsync<T>(
  iterable: Iterable<T>,
  predicate: (value: T, index: number) => boolean | PromiseLike<boolean>
): AsyncIterableIterator<T> {
  return asyncFilter(async (value: T, index: number) => {
    return await predicate(value, index)
  }, iterable)[Symbol.asyncIterator]()
}
