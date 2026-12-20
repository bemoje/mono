/**
 * The index of the first value that is `===` the value, or `-1`, as `Array.prototype.indexOf`. Reads no further once
 * it is found.
 */
export async function indexOfAsyncIterable<T>(iterable: AsyncIterable<T>, value: T): Promise<number> {
  let index = 0
  for await (const candidate of iterable) {
    if (candidate === value) {
      return index
    }
    index++
  }
  return -1
}
