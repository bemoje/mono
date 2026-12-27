/**
 * Deletes a property from an object and returns the modified object.
 * @example ```ts
 * const obj = { name: 'John', age: 30 };
 * objDelete(obj, 'age');
 * //=> { name: 'John' }
 * ```
 */
export function objDelete<T extends object, K extends keyof T>(obj: T, key: K): WithoutKey<T, K>

/**
 * Deletes a property from an object and returns the modified object, by a key that is known only at run time.
 */
export function objDelete<K extends PropertyKey, V>(obj: Record<K, V>, key: K): Partial<Record<K, V>>

/**
 * Deletes a property from an object and returns the modified object.
 */
export function objDelete<K extends PropertyKey, V>(obj: Record<K, V>, key: K): Partial<Record<K, V>> {
  delete obj[key]
  return obj
}

/** For a union of keys, a union: only one of them is deleted. A key as wide as `string` names no property to leave out. */
type WithoutKey<T, K extends keyof T> = K extends unknown
  ? Record<never, never> extends Record<K, unknown>
    ? T
    : Omit<T, K>
  : never
