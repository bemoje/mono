import type { AsyncSortOptions } from '../types/AsyncSortOptions'
import type { NoMethod } from '../internal/NoMethod'
import type { RankOf } from '../types/RankOf'
import { mapArrayAsync } from './mapArrayAsync'
import { rankColumnOf } from '../internal/rankColumnOf'
import { sortByRankColumns } from '../internal/sortByRankColumns'

/**
 * The values that the array holds at the call in a new array, ordered by what the selector gives, awaited once for each, the ranks compared as the
 * options say (`SortOrder`): with no method, by their strings. Equal ranks keep their order. A hole, its selector not
 * called, comes last as `undefined`.
 */
export async function sortArrayByAsync<T, const Options extends AsyncSortOptions = NoMethod>(
  array: readonly T[],
  rank: (value: T, index: number, array: readonly T[]) => RankOf<Options> | PromiseLike<RankOf<Options>>,
  options?: Options
): Promise<T[]> {
  // concat keeps a hole
  const values = ([] as T[]).concat(array)
  const ranks = await mapArrayAsync(
    values,
    (value, index) => {
      return rank(value, index, array)
    },
    options
  )
  return sortByRankColumns(values, [rankColumnOf(ranks, options)])
}
