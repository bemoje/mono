import { sortIterableByAsync } from './sortIterableByAsync'

/**
 * Reads all of it, and gives the values ordered by what the selector gives, awaited once for each, all at once. As
 * `sortArrayByAsync`.
 */
export async function sortAsyncIterableBy<T>(
  iterable: AsyncIterable<T>,
  rank: (value: T, index: number) => number | string | bigint | Date | PromiseLike<number | string | bigint | Date>
): Promise<T[]> {
  return await sortIterableByAsync(await Array.fromAsync(iterable), rank)
}
