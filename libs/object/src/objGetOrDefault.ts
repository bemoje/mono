import { hasOwnProperty } from './hasOwnProperty'

/**
 * Gets a property value from an object or creates it using a factory function if it doesn't exist.
 */
export function objGetOrDefault<K extends PropertyKey, V>(
  object: Record<K, V>,
  key: K,
  factory: (key: K) => V
): V {
  const value = object[key]
  return value !== undefined || hasOwnProperty(object, key) ? value : (object[key] = factory(key))
}
