import { callForm } from './internal/callForm'
import { findKeyInMap } from './core/findKeyInMap'
import { findKeyInObject } from './core/findKeyInObject'

const FORMS = {
  map: findKeyInMap,
  object: findKeyInObject,
}

/**
 * The first key whose value the predicate holds for, or `undefined`. For a Map or a plain object.
 */
export function findKey<K, V>(
  map: ReadonlyMap<K, V>,
  predicate: (value: V, key: K, map: ReadonlyMap<K, V>) => boolean
): K | undefined
export function findKey<T extends object>(
  object: T & { [Symbol.iterator]?: never },
  predicate: (value: T[keyof T & string], key: keyof T & string, object: T) => boolean
): (keyof T & string) | undefined
export function findKey(collection: object, ...rest: unknown[]): unknown {
  return callForm('findKey', FORMS, collection, rest)
}
