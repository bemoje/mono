import { someArrayAsync } from './someArrayAsync'

/**
 * Whether the predicate holds for any value. Concurrency as in `someArrayAsync`.
 */
export async function someSetAsync<T>(
  set: ReadonlySet<T>,
  predicate: (value: T, key: T, set: ReadonlySet<T>) => boolean | PromiseLike<boolean>,
  options?: { concurrency?: number }
): Promise<boolean> {
  return await someArrayAsync(
    Array.from(set),
    (value) => {
      return predicate(value, value, set)
    },
    options
  )
}
