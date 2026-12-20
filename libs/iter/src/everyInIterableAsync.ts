import { everyInArrayAsync } from './everyInArrayAsync'

/**
 * Whether the predicate holds for every value. Reads the whole input first; concurrency as in `everyInArrayAsync`.
 */
export async function everyInIterableAsync<T>(
  iterable: Iterable<T>,
  predicate: (value: T, index: number) => boolean | PromiseLike<boolean>,
  options?: { concurrency?: number }
): Promise<boolean> {
  return await everyInArrayAsync(
    Array.from(iterable),
    (value, index) => {
      return predicate(value, index)
    },
    options
  )
}
