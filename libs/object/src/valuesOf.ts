/**
 * Same as Object.values, with a type-safe return value. A Map gives its values.
 */
export function valuesOf<K, V>(map: ReadonlyMap<K, V>): V[]
export function valuesOf<T extends object>(object: T): T[keyof T & string][]
export function valuesOf(collection: object): unknown[] {
  return collection instanceof Map ? Array.from(collection.values()) : Object.values(collection)
}
