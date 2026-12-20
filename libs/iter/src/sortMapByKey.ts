import { sortEntriesByKey } from './sortEntriesByKey'

/**
 * The entries ordered by their keys, by the comparator, or as `toSorted` orders with none.
 */
export function sortMapByKey<K, V>(map: ReadonlyMap<K, V>, compare?: (a: K, b: K) => number): Map<K, V> {
  return new Map(sortEntriesByKey(map, compare))
}
