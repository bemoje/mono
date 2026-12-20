import { reverseIterable } from './reverseIterable'

/**
 * The entries in the opposite order.
 */
export function reverseMap<K, V>(map: ReadonlyMap<K, V>): Map<K, V> {
  return new Map(reverseIterable(map))
}
