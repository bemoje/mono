import { everyArrayAsync } from './everyArrayAsync'

/**
 * Whether the predicate holds for every value. Reads the whole input first; concurrency as in `everyArrayAsync`.
 */
export async function everyIterableAsync<T>(
  iterable: Iterable<T>,
  predicate: (value: T, index: number) => boolean | PromiseLike<boolean>,
  options?: { concurrency?: number }
): Promise<boolean> {
  return await everyArrayAsync(
    Array.from(iterable),
    (value, index) => {
      return predicate(value, index)
    },
    options
  )
}
