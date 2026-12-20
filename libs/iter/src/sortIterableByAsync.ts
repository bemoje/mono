import { sortArrayByAsync } from './sortArrayByAsync'

/**
 * The values in an array, ordered by what the selector gives, awaited once for each. As `sortArrayByAsync`.
 */
export async function sortIterableByAsync<T>(
  iterable: Iterable<T>,
  rank: (
    value: T,
    index: number
  ) => number | string | bigint | Date | PromiseLike<number | string | bigint | Date>,
  options?: { concurrency?: number }
): Promise<T[]> {
  return await sortArrayByAsync(
    Array.from(iterable),
    (value, index) => {
      return rank(value, index)
    },
    options
  )
}
