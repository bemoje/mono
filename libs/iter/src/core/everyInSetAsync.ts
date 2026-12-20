import { everyInArrayAsync } from './everyInArrayAsync'

/**
 * Whether the predicate holds for every value. Concurrency as in `everyInArrayAsync`.
 */
export async function everyInSetAsync<T>(
  set: ReadonlySet<T>,
  predicate: (value: T, key: T, set: ReadonlySet<T>) => boolean | PromiseLike<boolean>,
  options?: { concurrency?: number }
): Promise<boolean> {
  return await everyInArrayAsync(
    Array.from(set),
    (value) => {
      return predicate(value, value, set)
    },
    options
  )
}
