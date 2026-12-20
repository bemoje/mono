import { someInEntries } from './someInEntries'

/**
 * Whether the predicate holds for any value; `false` for none at all.
 */
export function someInMap<K, V>(
  map: ReadonlyMap<K, V>,
  predicate: (value: V, key: K, map: ReadonlyMap<K, V>) => boolean
): boolean {
  return someInEntries(map, (value, key) => {
    return predicate(value, key, map)
  })
}
