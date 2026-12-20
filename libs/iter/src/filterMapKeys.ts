import { filterEntriesKeys } from './filterEntriesKeys'

/**
 * Keeps the entries whose key the predicate holds for. A type guard narrows the keys.
 */
export function filterMapKeys<K, V, K2 extends K>(
  map: ReadonlyMap<K, V>,
  predicate: (key: K, value: V, map: ReadonlyMap<K, V>) => key is K2
): Map<K2, V>
export function filterMapKeys<K, V>(
  map: ReadonlyMap<K, V>,
  predicate: (key: K, value: V, map: ReadonlyMap<K, V>) => boolean
): Map<K, V>
export function filterMapKeys<K, V>(
  map: ReadonlyMap<K, V>,
  predicate: (key: K, value: V, map: ReadonlyMap<K, V>) => boolean
): Map<K, V> {
  return new Map(
    filterEntriesKeys(map, (key, value) => {
      return predicate(key, value, map)
    })
  )
}
