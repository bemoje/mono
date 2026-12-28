/**
 * Maps each value to several and gives them one after another, lazily, one at a time as they are asked for.
 */
export async function* flatMapAsyncIterable<T, R>(
  iterable: AsyncIterable<T>,
  mapper: (value: T, index: number) => Iterable<R> | PromiseLike<Iterable<R>>
): AsyncIterableIterator<Awaited<R>> {
  let index = 0
  for await (const value of iterable) {
    yield* await mapper(value, index++)
  }
}
