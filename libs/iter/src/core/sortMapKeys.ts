import { sortEntriesKeys } from './sortEntriesKeys'

/**
 * The entries ordered by their keys, by the comparator, or as `toSorted` orders with none.
 */
export function sortMapKeys<K, V>(map: ReadonlyMap<K, V>, compare?: (a: K, b: K) => number): Map<K, V> {
  return new Map(sortEntriesKeys(map, compare))
}
