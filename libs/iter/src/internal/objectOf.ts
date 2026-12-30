/**
 * An object of the pairs, each key an own key: a `'__proto__'` key never sets the prototype.
 */
export function objectOf<K extends PropertyKey, V>(pairs: Iterable<readonly [K, V]>): Record<K, V> {
  return Object.fromEntries(pairs) as Record<K, V>
}
