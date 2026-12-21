import { mapConcurrently } from '../internal/mapConcurrently'

/**
 * Every index the awaited predicate holds for, ascending. All predicates run, at most `concurrency` at once; with none,
 * all at once. A hole of a sparse array is skipped.
 */
export async function findIndicesInArrayAsync<T>(
  array: readonly T[],
  predicate: (value: T, index: number, array: readonly T[]) => boolean | PromiseLike<boolean>,
  options?: { concurrency?: number }
): Promise<number[]> {
  const holds = await mapConcurrently(
    array,
    (value, index) => {
      return predicate(value, index, array)
    },
    options
  )
  return holds.flatMap((isHeld, index) => {
    return isHeld ? [index] : []
  })
}
