import { mapConcurrently } from './internal/mapConcurrently'

/**
 * As `Array.prototype.findIndex`, async: the least index the predicate holds for, or `-1`. `concurrency` caps how many
 * predicates run at once; they start in index order, and none starts once its index cannot be the answer or one has
 * rejected. With no `concurrency` all start at once.
 */
export async function findIndexAsync<T>(
  array: readonly T[],
  predicate: (value: T, index: number, array: readonly T[]) => boolean | PromiseLike<boolean>,
  options?: { concurrency?: number }
): Promise<number> {
  const holds = await mapConcurrently(
    array,
    async (value, index, ctx) => {
      const isFound = await predicate(value, index, array)
      if (isFound) {
        // The predicates start in index order, so each index below this one has started
        ctx.stop()
      }
      return isFound
    },
    options
  )
  return holds.findIndex(Boolean)
}
