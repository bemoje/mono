import { findIndexInArrayAsync } from './findIndexInArrayAsync'

/**
 * Whether the predicate holds for any value; `false` for none at all. Predicates start in index order and none
 * starts once one gives `true`; with no `concurrency` all start at once.
 */
export async function someInArrayAsync<T>(
  array: readonly T[],
  predicate: (value: T, index: number, array: readonly T[]) => boolean | PromiseLike<boolean>,
  options?: { concurrency?: number }
): Promise<boolean> {
  return (await findIndexInArrayAsync(array, predicate, options)) !== -1
}
