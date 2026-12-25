import type { SortKeys } from '../internal/SortKeys'
import { adaptSortKeys } from '../internal/adaptSortKeys'
import { sortArrayBy } from './sortArrayBy'

/**
 * The entries ordered by what the selectors give, each called once for each entry. As `sortArrayBy`.
 */
export function sortMapBy<K, V>(
  map: ReadonlyMap<K, V>,
  ...keys: SortKeys<[value: V, key: K, map: ReadonlyMap<K, V>]>
): Map<K, V> {
  const keysOfPairs = adaptSortKeys(keys, (by) => {
    return ([key, value]: [K, V]) => {
      return by(value, key, map)
    }
  })
  return new Map(sortArrayBy(Array.from(map), ...keysOfPairs))
}
