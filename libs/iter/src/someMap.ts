import { someEntries } from './someEntries'

/**
 * Whether the predicate holds for any value; `false` for none at all.
 */
export function someMap<K, V>(
  map: ReadonlyMap<K, V>,
  predicate: (value: V, key: K, map: ReadonlyMap<K, V>) => boolean
): boolean {
  return someEntries(map, (value, key) => {
    return predicate(value, key, map)
  })
}
