import { callForm } from './internal/callForm'
import { keyOfMap } from './core/keyOfMap'
import { keyOfObject } from './core/keyOfObject'

const FORMS = {
  map: keyOfMap,
  object: keyOfObject,
}

/**
 * The first key that holds the value, or `undefined`. For a Map or a plain object.
 */
export function keyOf<K, V>(map: ReadonlyMap<K, V>, value: V): K | undefined
export function keyOf<T extends object>(
  object: T & { [Symbol.iterator]?: never },
  value: T[keyof T & string]
): (keyof T & string) | undefined
export function keyOf(collection: object, ...rest: unknown[]): unknown {
  return callForm('keyOf', FORMS, collection, rest)
}
