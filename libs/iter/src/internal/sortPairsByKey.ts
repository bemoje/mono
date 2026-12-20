import { compareAsStrings } from './compareAsStrings'
import { sortIterable } from '../core/sortIterable'

/**
 * The pairs in a new array, ordered by their keys, by the comparator, or as `toSorted` orders with none.
 */
export function sortPairsByKey<K, V>(
  pairs: Iterable<readonly [K, V]>,
  compare?: (a: K, b: K) => number
): (readonly [K, V])[] {
  const compareKeys = compare ?? compareAsStrings
  return sortIterable(pairs, (a, b) => {
    return compareKeys(a[0], b[0])
  })
}
