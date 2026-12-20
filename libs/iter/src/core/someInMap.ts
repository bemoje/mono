import { someInIterable } from './someInIterable'

/**
 * Whether the predicate holds for any value; `false` for none at all.
 */
export function someInMap<K, V>(
  map: ReadonlyMap<K, V>,
  predicate: (value: V, key: K, map: ReadonlyMap<K, V>) => boolean
): boolean {
  return someInIterable(map, ([key, value]) => {
    return predicate(value, key, map)
  })
}
