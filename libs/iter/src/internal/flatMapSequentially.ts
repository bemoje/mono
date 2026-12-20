/**
 * Maps each value to several and gives them one after another, lazily, one at a time as they are asked for, each
 * mapper awaited before the next value is read.
 */
export async function* flatMapSequentially<T, R>(
  iterable: AsyncIterable<T> | Iterable<T>,
  mapper: (value: T, index: number) => Iterable<R> | PromiseLike<Iterable<R>>
): AsyncGenerator<R> {
  let index = 0
  for await (const value of iterable) {
    yield* await mapper(value, index++)
  }
}
