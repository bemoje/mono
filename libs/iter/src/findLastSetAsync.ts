import { findLastArrayAsync } from './findLastArrayAsync'

/**
 * The last value the predicate holds for, or `undefined`. Concurrency as in `findLastArrayAsync`.
 */
export async function findLastSetAsync<T>(
  set: ReadonlySet<T>,
  predicate: (value: T, key: T, set: ReadonlySet<T>) => boolean | PromiseLike<boolean>,
  options?: { concurrency?: number }
): Promise<T | undefined> {
  return await findLastArrayAsync(
    Array.from(set),
    (value) => {
      return predicate(value, value, set)
    },
    options
  )
}
