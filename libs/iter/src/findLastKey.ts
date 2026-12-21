import { callForm } from './internal/callForm'
import { findLastKeyInMap } from './core/findLastKeyInMap'
import { findLastKeyInObject } from './core/findLastKeyInObject'

const FORMS = {
  map: findLastKeyInMap,
  object: findLastKeyInObject,
}

/**
 * The last key whose value the predicate holds for, or `undefined`. For a Map or a plain object.
 */
export function findLastKey<K, V>(
  map: ReadonlyMap<K, V>,
  predicate: (value: V, key: K, map: ReadonlyMap<K, V>) => boolean
): K | undefined
export function findLastKey<T extends object>(
  object: T & { [Symbol.iterator]?: never },
  predicate: (value: T[keyof T & string], key: keyof T & string, object: T) => boolean
): (keyof T & string) | undefined
export function findLastKey(collection: object, ...rest: unknown[]): unknown {
  return callForm('findLastKey', FORMS, collection, rest)
}
