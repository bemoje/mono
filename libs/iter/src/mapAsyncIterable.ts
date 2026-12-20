import asyncMap from 'iter-tools/methods/async-map'

/**
 * Maps each value, lazily, one at a time as they are asked for.
 */
export function mapAsyncIterable<T, R>(
  iterable: AsyncIterable<T>,
  mapper: (value: T, index: number) => R | PromiseLike<R>
): AsyncIterableIterator<R> {
  return asyncMap(async (value: T, index: number) => {
    return await mapper(value, index)
  }, iterable)[Symbol.asyncIterator]()
}
