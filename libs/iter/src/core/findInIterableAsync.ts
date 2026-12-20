import { findInArrayAsync } from './findInArrayAsync'

/**
 * The first value the predicate holds for, or `undefined`. Reads the whole input first; concurrency as in
 * `findInArrayAsync`.
 */
export async function findInIterableAsync<T>(
  iterable: Iterable<T>,
  predicate: (value: T, index: number) => boolean | PromiseLike<boolean>,
  options?: { concurrency?: number }
): Promise<T | undefined> {
  return await findInArrayAsync(
    Array.from(iterable),
    (value, index) => {
      return predicate(value, index)
    },
    options
  )
}
