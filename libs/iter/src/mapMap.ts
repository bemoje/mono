import { mapEntries } from './mapEntries'

/**
 * Maps the value of each entry and keeps its key.
 */
export function mapMap<K, V, R>(
  map: ReadonlyMap<K, V>,
  mapper: (value: V, key: K, map: ReadonlyMap<K, V>) => R
): Map<K, R> {
  return new Map(
    mapEntries(map, (value, key) => {
      return mapper(value, key, map)
    })
  )
}
