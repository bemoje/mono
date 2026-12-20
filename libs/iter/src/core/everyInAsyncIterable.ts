/**
 * Whether the predicate holds for every value, one at a time; reads no further once one gives `false`.
 */
export async function everyInAsyncIterable<T>(
  iterable: AsyncIterable<T>,
  predicate: (value: T, index: number) => boolean | PromiseLike<boolean>
): Promise<boolean> {
  let index = 0
  for await (const value of iterable) {
    if (!(await predicate(value, index++))) {
      return false
    }
  }
  return true
}
