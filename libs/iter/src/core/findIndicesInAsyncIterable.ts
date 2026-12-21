/**
 * Every index the predicate holds for, lazily, one at a time as they are asked for.
 */
export async function* findIndicesInAsyncIterable<T>(
  iterable: AsyncIterable<T>,
  predicate: (value: T, index: number) => boolean | PromiseLike<boolean>
): AsyncIterableIterator<number> {
  let index = 0
  for await (const value of iterable) {
    if (await predicate(value, index)) {
      yield index
    }
    index++
  }
}
