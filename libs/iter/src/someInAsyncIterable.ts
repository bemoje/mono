import asyncSome from 'iter-tools/methods/async-some'

/**
 * Whether the predicate holds for any value, one at a time; reads no further once one gives `true`.
 */
export async function someInAsyncIterable<T>(
  iterable: AsyncIterable<T>,
  predicate: (value: T, index: number) => boolean | PromiseLike<boolean>
): Promise<boolean> {
  return await asyncSome(async (value: T, index: number) => {
    return await predicate(value, index)
  }, iterable)
}
