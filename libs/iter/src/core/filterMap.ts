import { filterIterable } from './filterIterable'

/**
 * Keeps the entries whose value the predicate holds for. A type guard narrows the values.
 */
export function filterMap<K, V, V2 extends V>(
  map: ReadonlyMap<K, V>,
  predicate: (value: V, key: K, map: ReadonlyMap<K, V>) => value is V2
): Map<K, V2>
export function filterMap<K, V>(
  map: ReadonlyMap<K, V>,
  predicate: (value: V, key: K, map: ReadonlyMap<K, V>) => boolean
): Map<K, V>
export function filterMap<K, V>(
  map: ReadonlyMap<K, V>,
  predicate: (value: V, key: K, map: ReadonlyMap<K, V>) => boolean
): Map<K, V> {
  return new Map(
    filterIterable(map, ([key, value]) => {
      return predicate(value, key, map)
    })
  )
}
