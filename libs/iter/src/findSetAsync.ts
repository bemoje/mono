import { findArrayAsync } from './findArrayAsync'

/**
 * The first value the predicate holds for, or `undefined`. Concurrency as in `findArrayAsync`.
 */
export async function findSetAsync<T>(
  set: ReadonlySet<T>,
  predicate: (value: T, key: T, set: ReadonlySet<T>) => boolean | PromiseLike<boolean>,
  options?: { concurrency?: number }
): Promise<T | undefined> {
  return await findArrayAsync(
    Array.from(set),
    (value) => {
      return predicate(value, value, set)
    },
    options
  )
}
