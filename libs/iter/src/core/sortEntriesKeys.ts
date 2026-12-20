import { compareAsStrings } from '../internal/compareAsStrings'
import { pairsOf } from '../internal/pairsOf'
import { sortIterable } from './sortIterable'

/**
 * The pairs ordered by their keys, by the comparator, or as `toSorted` orders with none.
 */
export function sortEntriesKeys<K, V>(
  entries: Iterable<readonly [K, V]>,
  compare?: (a: K, b: K) => number
): [K, V][] {
  const compareKeys = compare ?? compareAsStrings
  return pairsOf(
    sortIterable(entries, (a, b) => {
      return compareKeys(a[0], b[0])
    })
  )
}
