import { findLastInArrayAsync } from './findLastInArrayAsync'

/**
 * The last value the predicate holds for, or `undefined`. Concurrency as in `findLastInArrayAsync`.
 */
export async function findLastInSetAsync<T>(
  set: ReadonlySet<T>,
  predicate: (value: T, key: T, set: ReadonlySet<T>) => boolean | PromiseLike<boolean>,
  options?: { concurrency?: number }
): Promise<T | undefined> {
  return await findLastInArrayAsync(
    Array.from(set),
    (value) => {
      return predicate(value, value, set)
    },
    options
  )
}
