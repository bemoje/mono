import type { RankOf } from '../internal/RankOf'
import type { SortOrder } from '../internal/SortOrder'
import { sortIterableByAsync } from './sortIterableByAsync'

/**
 * Reads all of it, and gives the values ordered by what the selector gives, awaited once for each, all at once. As
 * `sortArrayByAsync`.
 */
export async function sortAsyncIterableBy<T, const Order extends SortOrder = SortOrder>(
  iterable: AsyncIterable<T>,
  rank: (value: T, index: number) => RankOf<Order> | PromiseLike<RankOf<Order>>,
  order?: Order
): Promise<T[]> {
  return await sortIterableByAsync(await Array.fromAsync(iterable), rank, order)
}
