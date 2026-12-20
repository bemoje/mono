import { concatIterables } from './concatIterables'

/**
 * The entries of each, one after another. A later key is over an earlier one, and keeps the earlier one's place.
 */
export function concatMaps<K, V>(...maps: ReadonlyMap<K, V>[]): Map<K, V> {
  return new Map(concatIterables(...maps))
}
