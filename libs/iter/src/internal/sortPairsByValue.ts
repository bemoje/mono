import { compareAsStrings } from './compareAsStrings'
import { sortIterable } from '../core/sortIterable'

/**
 * The pairs in a new array, ordered by their values, by the comparator, or as `toSorted` orders with none.
 */
export function sortPairsByValue<K, V>(
  pairs: Iterable<readonly [K, V]>,
  compare?: (a: V, b: V) => number
): (readonly [K, V])[] {
  const compareValues = compare ?? compareAsStrings
  return sortIterable(pairs, (a, b) => {
    return compareValues(a[1], b[1])
  })
}
