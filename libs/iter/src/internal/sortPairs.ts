import type { Callback } from './Callback'
import type { Pair } from './Pair'
import { rankColumnOf } from './rankColumnOf'
import { sortByRankColumns } from './sortByRankColumns'

/**
 * The pairs in a new array, ordered by their keys (0) or their values (1): by the comparator, or as `toSorted` orders
 * with none.
 */
export function sortPairs(pairs: Iterable<Pair>, side: 0 | 1, compare?: Callback): Pair[] {
  const sorted = Array.from(pairs)
  if (compare) {
    return sorted.sort((a, b) => {
      return compare(a[side], b[side])
    })
  }
  const ranks = sorted.map((pair) => {
    return pair[side]
  })
  return sortByRankColumns(sorted, [rankColumnOf(ranks)])
}
