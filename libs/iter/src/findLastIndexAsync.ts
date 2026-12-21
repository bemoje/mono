import { findIndexAsync } from './findIndexAsync'

/**
 * As `Array.prototype.findLastIndex`, async: the greatest index the predicate holds for, or `-1`. `concurrency` caps how
 * many predicates run at once; they start from the last index down, and none starts once its index cannot be the answer
 * or one has rejected. With no `concurrency` all start at once.
 */
export async function findLastIndexAsync<T>(
  array: readonly T[],
  predicate: (value: T, index: number, array: readonly T[]) => boolean | PromiseLike<boolean>,
  options?: { concurrency?: number }
): Promise<number> {
  const lastIndex = array.length - 1
  // slice and reverse keep a hole a hole, so it is skipped
  const reversedIndex = await findIndexAsync(
    array.slice().reverse(),
    (value, index) => {
      return predicate(value, lastIndex - index, array)
    },
    options
  )
  return reversedIndex === -1 ? -1 : lastIndex - reversedIndex
}
