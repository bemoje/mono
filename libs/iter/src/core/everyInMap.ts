import { everyInEntries } from './everyInEntries'

/**
 * Whether the predicate holds for every value; `true` for none at all.
 */
export function everyInMap<K, V>(
  map: ReadonlyMap<K, V>,
  predicate: (value: V, key: K, map: ReadonlyMap<K, V>) => boolean
): boolean {
  return everyInEntries(map, (value, key) => {
    return predicate(value, key, map)
  })
}
