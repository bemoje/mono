import { someInArrayAsync } from './someInArrayAsync'

/**
 * Whether the predicate holds for any value. Concurrency as in `someInArrayAsync`.
 */
export async function someInSetAsync<T>(
  set: ReadonlySet<T>,
  predicate: (value: T, key: T, set: ReadonlySet<T>) => boolean | PromiseLike<boolean>,
  options?: { concurrency?: number }
): Promise<boolean> {
  return await someInArrayAsync(
    Array.from(set),
    (value) => {
      return predicate(value, value, set)
    },
    options
  )
}
