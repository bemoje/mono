/**
 * The values of each, sync or async, one after another, lazily, one at a time as they are asked for.
 */
export async function* concatAsyncIterables<T>(
  ...iterables: (AsyncIterable<T> | Iterable<T>)[]
): AsyncIterableIterator<T> {
  for (const iterable of iterables) {
    yield* iterable
  }
}
