/**
 * The index of the first value the predicate holds for, or `-1`, one at a time; reads no further once it is found.
 */
export async function findIndexInAsyncIterable<T>(
  iterable: AsyncIterable<T>,
  predicate: (value: T, index: number) => boolean | PromiseLike<boolean>
): Promise<number> {
  let index = 0
  for await (const value of iterable) {
    if (await predicate(value, index)) {
      return index
    }
    index++
  }
  return -1
}
