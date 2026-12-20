import { findInArrayAsync } from './findInArrayAsync'

/**
 * The first value the predicate holds for, or `undefined`. Concurrency as in `findInArrayAsync`.
 */
export async function findInSetAsync<T>(
  set: ReadonlySet<T>,
  predicate: (value: T, key: T, set: ReadonlySet<T>) => boolean | PromiseLike<boolean>,
  options?: { concurrency?: number }
): Promise<T | undefined> {
  return await findInArrayAsync(
    Array.from(set),
    (value) => {
      return predicate(value, value, set)
    },
    options
  )
}
