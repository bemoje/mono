import { findIndexInArrayAsync } from './findIndexInArrayAsync'

/**
 * The first value the predicate holds for, or `undefined`. Predicates start in index order and none starts once the
 * answer is known; with no `concurrency` all start at once.
 */
export async function findInArrayAsync<T>(
  array: readonly T[],
  predicate: (value: T, index: number, array: readonly T[]) => boolean | PromiseLike<boolean>,
  options?: { concurrency?: number }
): Promise<T | undefined> {
  const index = await findIndexInArrayAsync(array, predicate, options)
  return index === -1 ? undefined : array[index]
}
