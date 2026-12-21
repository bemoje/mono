/**
 * Same as Object.entries, with the keys typed as keyof T. A Map gives its entries.
 */
export function entriesOf<K, V>(map: ReadonlyMap<K, V>): [K, V][]
export function entriesOf<T extends object>(object: T): [keyof T & string, T[keyof T & string]][]
export function entriesOf(collection: object): unknown[] {
  return collection instanceof Map ? Array.from(collection.entries()) : Object.entries(collection)
}
