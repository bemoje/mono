import { callForm } from './internal/callForm'
import { lastKeyOfMap } from './core/lastKeyOfMap'
import { lastKeyOfObject } from './core/lastKeyOfObject'

const FORMS = {
  map: lastKeyOfMap,
  object: lastKeyOfObject,
}

/**
 * The last key that holds the value, or `undefined`. For a Map or a plain object.
 */
export function lastKeyOf<K, V>(map: ReadonlyMap<K, V>, value: V): K | undefined
export function lastKeyOf<T extends object>(
  object: T & { [Symbol.iterator]?: never },
  value: T[keyof T & string]
): (keyof T & string) | undefined
export function lastKeyOf(collection: object, ...rest: unknown[]): unknown {
  return callForm('lastKeyOf', FORMS, collection, rest)
}
