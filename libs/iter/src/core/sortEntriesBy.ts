import { pairsOf } from '../internal/pairsOf'
import { sortArrayBy } from './sortArrayBy'

/**
 * The pairs ordered by what the selector gives, called once for each. As `sortArrayBy`.
 */
export function sortEntriesBy<K, V>(
  entries: Iterable<readonly [K, V]>,
  rank: (value: V, key: K, entries: Iterable<readonly [K, V]>) => number | string | bigint | Date
): [K, V][] {
  return sortArrayBy(pairsOf(entries), ([key, value]) => {
    return rank(value, key, entries)
  })
}
