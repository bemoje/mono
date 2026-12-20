/**
 * Each value with its index, `[index, value]`, lazily.
 */
export function* enumerate<T>(iterable: Iterable<T>): Generator<[number, T]> {
  let index = 0
  for (const value of iterable) {
    yield [index++, value]
  }
}
