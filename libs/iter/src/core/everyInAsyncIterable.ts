import asyncEvery from 'iter-tools/methods/async-every'

/**
 * Whether the predicate holds for every value, one at a time; reads no further once one gives `false`.
 */
export async function everyInAsyncIterable<T>(
  iterable: AsyncIterable<T>,
  predicate: (value: T, index: number) => boolean | PromiseLike<boolean>
): Promise<boolean> {
  // iter-tools hands the index too; its type leaves it out
  const test = async (value: T, index: number) => {
    return await predicate(value, index)
  }
  return await asyncEvery(test as (value: T) => Promise<boolean>, iterable)
}
