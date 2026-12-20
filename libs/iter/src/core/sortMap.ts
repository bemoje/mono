import { sortEntries } from './sortEntries'

/**
 * The entries ordered by their values, by the comparator, or as `toSorted` orders with none.
 */
export function sortMap<K, V>(map: ReadonlyMap<K, V>, compare?: (a: V, b: V) => number): Map<K, V> {
  return new Map(sortEntries(map, compare))
}
