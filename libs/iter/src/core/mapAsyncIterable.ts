/**
 * Maps each value, lazily, one at a time as they are asked for.
 */
export async function* mapAsyncIterable<T, R>(
  iterable: AsyncIterable<T>,
  mapper: (value: T, index: number) => R
): AsyncIterableIterator<Awaited<R>> {
  let index = 0
  for await (const value of iterable) {
    yield await mapper(value, index++)
  }
}
