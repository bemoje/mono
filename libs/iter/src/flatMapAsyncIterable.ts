import asyncFlatMap from 'iter-tools/methods/async-flat-map'

/**
 * Maps each value to several and gives them one after another, lazily, one at a time as they are asked for.
 */
export function flatMapAsyncIterable<T, R>(
  iterable: AsyncIterable<T>,
  mapper: (value: T, index: number) => Iterable<R> | PromiseLike<Iterable<R>>
): AsyncIterableIterator<R> {
  return asyncFlatMap(async (value: T, index: number) => {
    return await mapper(value, index)
  }, iterable)[Symbol.asyncIterator]()
}
