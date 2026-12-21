/**
 * Same as Object.keys, with the keys typed as the string keys of T. A Map gives its keys.
 */
export function keysOf<K, V>(map: ReadonlyMap<K, V>): K[]
export function keysOf<T extends object>(object: T): (keyof T & string)[]
export function keysOf(collection: object): unknown[] {
  return collection instanceof Map ? Array.from(collection.keys()) : Object.keys(collection)
}
