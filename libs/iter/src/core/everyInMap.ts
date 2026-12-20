import { everyInIterable } from './everyInIterable'

/**
 * Whether the predicate holds for every value; `true` for none at all.
 */
export function everyInMap<K, V>(
  map: ReadonlyMap<K, V>,
  predicate: (value: V, key: K, map: ReadonlyMap<K, V>) => boolean
): boolean {
  return everyInIterable(map, ([key, value]) => {
    return predicate(value, key, map)
  })
}
