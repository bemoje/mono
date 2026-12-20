import asyncFind from 'iter-tools/methods/async-find'

/**
 * The first value the predicate holds for, or `undefined`, one at a time; reads no further once it is found.
 */
export async function findAsyncIterable<T>(
  iterable: AsyncIterable<T>,
  predicate: (value: T, index: number) => boolean | PromiseLike<boolean>
): Promise<T | undefined> {
  return await asyncFind(async (value: T, index: number) => {
    return await predicate(value, index)
  }, iterable)
}
