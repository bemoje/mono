/**
 * Maps each value, lazily, one at a time as they are asked for, each mapper awaited before the next value is read.
 */
export async function* mapSequentially<T, R>(
  iterable: AsyncIterable<T> | Iterable<T>,
  mapper: (value: T, index: number) => R | PromiseLike<R>
): AsyncGenerator<R> {
  let index = 0
  for await (const value of iterable) {
    yield await mapper(value, index++)
  }
}
