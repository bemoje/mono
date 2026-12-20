import { findIndexArrayAsync } from './findIndexArrayAsync'
import { reverseIterable } from './reverseIterable'

/**
 * The last value the predicate holds for, or `undefined`. Predicates start from the last index down and none starts
 * once the answer is known; with no `concurrency` all start at once.
 */
export async function findLastArrayAsync<T>(
  array: readonly T[],
  predicate: (value: T, index: number, array: readonly T[]) => boolean | PromiseLike<boolean>,
  options?: { concurrency?: number }
): Promise<T | undefined> {
  const reversed = reverseIterable(array)
  const index = await findIndexArrayAsync(
    reversed,
    (value, reversedIndex) => {
      return predicate(value, array.length - 1 - reversedIndex, array)
    },
    options
  )
  return index === -1 ? undefined : reversed[index]
}
