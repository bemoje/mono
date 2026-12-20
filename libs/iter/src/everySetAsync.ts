import { everyArrayAsync } from './everyArrayAsync'

/**
 * Whether the predicate holds for every value. Concurrency as in `everyArrayAsync`.
 */
export async function everySetAsync<T>(
  set: ReadonlySet<T>,
  predicate: (value: T, key: T, set: ReadonlySet<T>) => boolean | PromiseLike<boolean>,
  options?: { concurrency?: number }
): Promise<boolean> {
  return await everyArrayAsync(
    Array.from(set),
    (value) => {
      return predicate(value, value, set)
    },
    options
  )
}
