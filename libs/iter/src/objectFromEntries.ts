import { objectOf } from './internal/objectOf'

/**
 * An object of the pairs, a later key over an earlier one. Each key is an own key: a `__proto__` key never sets the
 * prototype.
 */
export function objectFromEntries<K extends string, V>(mapLike: Iterable<readonly [K, V]>): Record<K, V>
export function objectFromEntries<K, V>(mapLike: Iterable<readonly [K, V]>): Record<Extract<K, string> | string, V>
export function objectFromEntries<K, V>(mapLike: Iterable<readonly [K, V]>): Record<string, V> {
  // Object.fromEntries makes any key a property key, as the overloads promise
  return objectOf(mapLike as Iterable<readonly [string, V]>)
}
