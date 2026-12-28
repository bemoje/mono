import type { Simplify } from 'type-fest'

/**
 * Sets a value for a key in an object and returns the object, typed with the key.
 */
export function objSet<T extends object, K extends PropertyKey, V>(
  obj: T,
  key: K,
  value: V
): Simplify<T & { [P in K]: V }> {
  Reflect.set(obj, key, value)
  return obj as never
}
