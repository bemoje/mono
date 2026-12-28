/**
 * Maps each value to several and gives them one after another, lazily, one at a time as they are asked for. The mapper
 * gets a value that is a promise as it is.
 */
export async function* flatMapIterableAsync<T, R>(
  iterable: Iterable<T>,
  mapper: (value: T, index: number) => Iterable<R> | PromiseLike<Iterable<R>>
): AsyncIterableIterator<Awaited<R>> {
  let index = 0
  for (const value of iterable) {
    yield* await mapper(value, index++)
  }
}
