import { someInArrayAsync } from './someInArrayAsync'

/**
 * Whether the predicate holds for any value. Reads the whole input first; concurrency as in `someInArrayAsync`.
 */
export async function someInIterableAsync<T>(
  iterable: Iterable<T>,
  predicate: (value: T, index: number) => boolean | PromiseLike<boolean>,
  options?: { concurrency?: number }
): Promise<boolean> {
  return await someInArrayAsync(
    Array.from(iterable),
    (value, index) => {
      return predicate(value, index)
    },
    options
  )
}
