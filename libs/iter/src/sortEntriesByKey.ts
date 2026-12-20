import { compareAsStrings } from './internal/compareAsStrings'
import { pairsOf } from './internal/pairsOf'
import { sortIterable } from './sortIterable'

/**
 * The pairs ordered by their keys, by the comparator, or as `toSorted` orders with none.
 */
export function sortEntriesByKey<K, V>(
  entries: Iterable<readonly [K, V]>,
  compare: (a: K, b: K) => number = compareAsStrings
): [K, V][] {
  return pairsOf(
    sortIterable(entries, (a, b) => {
      return compare(a[0], b[0])
    })
  )
}
