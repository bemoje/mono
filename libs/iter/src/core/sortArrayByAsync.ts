import { mapArrayAsync } from './mapArrayAsync'
import { sortByRanks } from '../internal/sortByRanks'

/**
 * The values in a new array, ordered by what the selector gives, awaited once for each. Equal ranks keep their order;
 * a `NaN` rank, an invalid Date too, comes last. A hole, its selector not called, comes after them as `undefined`.
 */
export async function sortArrayByAsync<T>(
  array: readonly T[],
  rank: (
    value: T,
    index: number,
    array: readonly T[]
  ) => number | string | bigint | Date | PromiseLike<number | string | bigint | Date>,
  options?: { concurrency?: number }
): Promise<T[]> {
  const ranks = await mapArrayAsync(array, rank, options)
  return sortByRanks(array, ranks)
}
