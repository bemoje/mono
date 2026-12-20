import { findArrayAsync } from './findArrayAsync'

/**
 * The first value the predicate holds for, or `undefined`. Reads the whole input first; concurrency as in
 * `findArrayAsync`.
 */
export async function findIterableAsync<T>(
  iterable: Iterable<T>,
  predicate: (value: T, index: number) => boolean | PromiseLike<boolean>,
  options?: { concurrency?: number }
): Promise<T | undefined> {
  return await findArrayAsync(
    Array.from(iterable),
    (value, index) => {
      return predicate(value, index)
    },
    options
  )
}
