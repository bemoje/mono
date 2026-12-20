import { someArrayAsync } from './someArrayAsync'

/**
 * Whether the predicate holds for any value. Reads the whole input first; concurrency as in `someArrayAsync`.
 */
export async function someIterableAsync<T>(
  iterable: Iterable<T>,
  predicate: (value: T, index: number) => boolean | PromiseLike<boolean>,
  options?: { concurrency?: number }
): Promise<boolean> {
  return await someArrayAsync(
    Array.from(iterable),
    (value, index) => {
      return predicate(value, index)
    },
    options
  )
}
