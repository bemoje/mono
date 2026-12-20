/**
 * The first value the predicate holds for, or `undefined`, one at a time; reads no further once it is found. A type guard
 * narrows it.
 */
export function findInAsyncIterable<T, S extends T>(
  iterable: AsyncIterable<T>,
  predicate: (value: T, index: number) => value is S
): Promise<S | undefined>
export function findInAsyncIterable<T>(
  iterable: AsyncIterable<T>,
  predicate: (value: T, index: number) => boolean | PromiseLike<boolean>
): Promise<T | undefined>
export async function findInAsyncIterable<T>(
  iterable: AsyncIterable<T>,
  predicate: (value: T, index: number) => boolean | PromiseLike<boolean>
): Promise<T | undefined> {
  let index = 0
  for await (const value of iterable) {
    if (await predicate(value, index++)) {
      return value
    }
  }
  return undefined
}
