import type { SortOrder } from '../types/SortOrder'
import { rankColumnOf } from './rankColumnOf'
import { sortByRankColumns } from './sortByRankColumns'

/**
 * The values in the order of their ranks, a new array, the ranks compared as the order says: with none, by their
 * strings. Equal ranks keep their order. A hole of a sparse array comes last, as `undefined`, as `toSorted` gives it.
 */
export function sortByRanks<T>(values: readonly T[], ranks: readonly unknown[], order?: SortOrder): T[] {
  return sortByRankColumns(values, [rankColumnOf(ranks, order)])
}
