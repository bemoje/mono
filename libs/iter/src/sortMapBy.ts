import { sortEntriesBy } from './sortEntriesBy'

/**
 * The entries ordered by what the selector gives, called once for each. As `sortArrayBy`.
 */
export function sortMapBy<K, V>(
  map: ReadonlyMap<K, V>,
  rank: (value: V, key: K, map: ReadonlyMap<K, V>) => number | string | bigint | Date
): Map<K, V> {
  return new Map(
    sortEntriesBy(map, (value, key) => {
      return rank(value, key, map)
    })
  )
}
