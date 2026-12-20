import { callForm } from './internal/callForm'
import { mapMapKeys } from './core/mapMapKeys'
import { mapObjectKeys } from './core/mapObjectKeys'

const FORMS = {
  map: mapMapKeys,
  object: mapObjectKeys,
}

/**
 * A new collection with the keys the mapper gives, the values kept. For a Map or a plain object.
 */
export function mapKeys<K, V, K2>(
  map: ReadonlyMap<K, V>,
  mapper: (key: K, value: V, map: ReadonlyMap<K, V>) => K2
): Map<K2, V>
export function mapKeys<T extends object, K2 extends PropertyKey>(
  object: T & { [Symbol.iterator]?: never },
  mapper: (key: keyof T & string, value: T[keyof T & string], object: T) => K2
): { [K in K2]: T[keyof T & string] }
export function mapKeys(collection: object, ...rest: unknown[]): unknown {
  return callForm('mapKeys', FORMS, collection, rest)
}
