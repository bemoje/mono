import { everyEntries } from './everyEntries'

/**
 * Whether the predicate holds for every value; `true` for none at all.
 */
export function everyMap<K, V>(
  map: ReadonlyMap<K, V>,
  predicate: (value: V, key: K, map: ReadonlyMap<K, V>) => boolean
): boolean {
  return everyEntries(map, (value, key) => {
    return predicate(value, key, map)
  })
}
