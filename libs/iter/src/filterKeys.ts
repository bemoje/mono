import { callForm } from './internal/callForm'
import { filterMapKeys } from './core/filterMapKeys'
import { filterObjectKeys } from './core/filterObjectKeys'

const FORMS = {
  map: filterMapKeys,
  object: filterObjectKeys,
}

/**
 * Keeps the entries whose key the predicate holds for. A type guard narrows the keys. For a Map or a plain object.
 */
export function filterKeys<K, V, K2 extends K>(
  map: ReadonlyMap<K, V>,
  predicate: (key: K, value: V, map: ReadonlyMap<K, V>) => key is K2
): Map<K2, V>
export function filterKeys<K, V>(
  map: ReadonlyMap<K, V>,
  predicate: (key: K, value: V, map: ReadonlyMap<K, V>) => boolean
): Map<K, V>
export function filterKeys<T extends object, K2 extends keyof T & string>(
  object: T & { [Symbol.iterator]?: never },
  predicate: (key: keyof T & string, value: T[keyof T & string], object: T) => key is K2
): { [K in K2]: T[K] }
export function filterKeys<T extends object>(
  object: T & { [Symbol.iterator]?: never },
  predicate: (key: keyof T & string, value: T[keyof T & string], object: T) => boolean
): Partial<T>
export function filterKeys(collection: object, ...rest: unknown[]): unknown {
  return callForm('filterKeys', FORMS, collection, rest)
}
