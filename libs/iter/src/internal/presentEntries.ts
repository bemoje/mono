/**
 * Each `[index, value]` of the array, lazily, skipping a hole as `Array.prototype.reduce` does.
 */
export function* presentEntries<T>(array: readonly T[]): Generator<[number, T]> {
  const { length } = array
  for (let index = 0; index < length; index++) {
    if (index in array) {
      yield [index, array[index]]
    }
  }
}
