import { mapEntriesKeys } from './mapEntriesKeys'

/**
 * Maps the key of each entry and keeps its value. A later entry is over an earlier one of the same new key.
 */
export function mapMapKeys<K, V, K2>(
  map: ReadonlyMap<K, V>,
  mapper: (key: K, value: V, map: ReadonlyMap<K, V>) => K2
): Map<K2, V> {
  return new Map(
    mapEntriesKeys(map, (key, value) => {
      return mapper(key, value, map)
    })
  )
}
