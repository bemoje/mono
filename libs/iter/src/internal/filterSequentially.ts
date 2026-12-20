/**
 * Keeps the values the predicate holds for, lazily, one at a time as they are asked for, each predicate awaited before
 * the next value is read.
 */
export async function* filterSequentially<T>(
  iterable: AsyncIterable<T> | Iterable<T>,
  predicate: (value: T, index: number) => boolean | PromiseLike<boolean>
): AsyncGenerator<T> {
  let index = 0
  for await (const value of iterable) {
    if (await predicate(value, index++)) {
      yield value
    }
  }
}
