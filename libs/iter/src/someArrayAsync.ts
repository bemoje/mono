import { findIndexArrayAsync } from './findIndexArrayAsync'

/**
 * Whether the predicate holds for any value; `false` for none at all. Predicates start in index order and none
 * starts once one gives `true`; with no `concurrency` all start at once.
 */
export async function someArrayAsync<T>(
  array: readonly T[],
  predicate: (value: T, index: number, array: readonly T[]) => boolean | PromiseLike<boolean>,
  options?: { concurrency?: number }
): Promise<boolean> {
  return (await findIndexArrayAsync(array, predicate, options)) !== -1
}
