import type { Callback } from './Callback'
import type { Pair } from './Pair'
import { compareUndefinedLast } from './compareUndefinedLast'
import { rankColumnOf } from './rankColumnOf'
import { sortByRankColumns } from './sortByRankColumns'

/**
 * The pairs in a new array, ordered by their keys (0) or their values (1): by the comparator, or as
 * `Array.prototype.toSorted` orders with none. `undefined` comes last by both.
 */
export function sortPairs(pairs: Iterable<Pair>, side: 0 | 1, compare?: Callback): Pair[] {
  const unsorted = Array.from(pairs)
  if (compare) {
    return unsorted.sort((a, b) => {
      return compareUndefinedLast(a[side], b[side], compare)
    })
  }
  const ranks = unsorted.map((pair) => {
    return pair[side]
  })
  return sortByRankColumns(unsorted, [rankColumnOf(ranks)])
}
