import { flatMapEntries } from './flatMapEntries'

/**
 * Maps each entry to several entries. A later key is over an earlier one.
 */
export function flatMapMap<K, V, K2, V2>(
  map: ReadonlyMap<K, V>,
  mapper: (value: V, key: K, map: ReadonlyMap<K, V>) => Iterable<readonly [K2, V2]>
): Map<K2, V2> {
  return new Map(
    flatMapEntries(map, (value, key) => {
      return mapper(value, key, map)
    })
  )
}
