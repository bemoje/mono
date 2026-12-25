import { concatIterables } from './concatIterables'

/**
 * The entries of each, one after another. A later key is over an earlier one, and keeps the earlier one's place.
 */
export function concatMaps<K, V>(...maps: ReadonlyMap<K, V>[]): Map<K, V>
export function concatMaps<M extends ReadonlyMap<unknown, unknown>[]>(
  ...maps: M
): M[number] extends ReadonlyMap<infer K, infer V> ? Map<K, V> : never
export function concatMaps(...maps: ReadonlyMap<unknown, unknown>[]): Map<unknown, unknown> {
  return new Map(concatIterables(...maps))
}
