/**
 * Keeps the values the predicate holds for, lazily, one at a time as they are asked for. A type guard narrows them.
 */
export function filterAsyncIterable<T, S extends T>(
  iterable: AsyncIterable<T>,
  predicate: (value: T, index: number) => value is S
): AsyncIterableIterator<S>
export function filterAsyncIterable<T>(
  iterable: AsyncIterable<T>,
  predicate: (value: T, index: number) => boolean | PromiseLike<boolean>
): AsyncIterableIterator<T>
export async function* filterAsyncIterable<T>(
  iterable: AsyncIterable<T>,
  predicate: (value: T, index: number) => boolean | PromiseLike<boolean>
): AsyncIterableIterator<T> {
  let index = 0
  for await (const value of iterable) {
    if (await predicate(value, index++)) {
      yield value
    }
  }
}
