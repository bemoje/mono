import { findIndexArrayAsync } from './findIndexArrayAsync'

/**
 * Whether the predicate holds for every value; `true` for none at all. Predicates start in index order and none
 * starts once one gives `false`; with no `concurrency` all start at once.
 */
export async function everyArrayAsync<T>(
  array: readonly T[],
  predicate: (value: T, index: number, array: readonly T[]) => boolean | PromiseLike<boolean>,
  options?: { concurrency?: number }
): Promise<boolean> {
  const failing = await findIndexArrayAsync(
    array,
    async (value, index) => {
      return !(await predicate(value, index, array))
    },
    options
  )
  return failing === -1
}
