/**
 * Keeps the values the predicate holds for, lazily, one at a time as they are asked for. The predicate gets a value that
 * is a promise as it is; an async iterable can give only what it resolves to.
 */
export async function* filterIterableAsync<T>(
  iterable: Iterable<T>,
  predicate: (value: T, index: number) => boolean | PromiseLike<boolean>
): AsyncIterableIterator<Awaited<T>> {
  let index = 0
  for (const value of iterable) {
    if (await predicate(value, index++)) {
      yield value
    }
  }
}
