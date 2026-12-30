import type { SortKeys } from '../types/SortKeys'
import { mapArrayAsync } from './mapArrayAsync'
import { rankColumnOf } from '../internal/rankColumnOf'
import { resolveSortKey } from '../internal/resolveSortKey'
import { sortByRankColumns } from '../internal/sortByRankColumns'

/**
 * Reads all of it, and gives the values in an array, ordered by the keys, a later one for what the earlier ones
 * rank the same: what a key gives is awaited, for all values and keys at once.
 */
export async function sortAsyncIterableBy<T>(
  iterable: AsyncIterable<T>,
  ...keys: SortKeys<[value: T, index: number], true>
): Promise<T[]> {
  const values = await Array.fromAsync(iterable)
  const columns = await Promise.all(
    keys.map(async (key) => {
      const { by, order } = resolveSortKey(key)
      const ranks = await mapArrayAsync(values, (value, index) => {
        return by(value, index)
      })
      return rankColumnOf(ranks, order)
    })
  )
  return sortByRankColumns(values, columns)
}
