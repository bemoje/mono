/**
 * The index of the first value that is `===` the value, or `-1`, as `Array.prototype.indexOf`. Reads no further once
 * it is found.
 */
export function indexOfIterable<T>(iterable: Iterable<T>, value: T): number {
  let index = 0
  for (const candidate of iterable) {
    if (candidate === value) {
      return index
    }
    index++
  }
  return -1
}
