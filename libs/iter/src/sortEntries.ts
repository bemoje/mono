import { compareAsStrings } from './internal/compareAsStrings'
import { pairsOf } from './internal/pairsOf'
import { sortIterable } from './sortIterable'

/**
 * The pairs ordered by their values, by the comparator, or as `toSorted` orders with none.
 */
export function sortEntries<K, V>(
  entries: Iterable<readonly [K, V]>,
  compare: (a: V, b: V) => number = compareAsStrings
): [K, V][] {
  return pairsOf(
    sortIterable(entries, (a, b) => {
      return compare(a[1], b[1])
    })
  )
}
