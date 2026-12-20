import { findEntries } from './findEntries'
import { pairsOfObject } from './internal/pairsOfObject'

/**
 * The first own string-keyed value the predicate holds for, or `undefined`. A type guard narrows it.
 */
export function findObject<T extends object, S extends T[keyof T & string]>(
  object: T,
  predicate: (value: T[keyof T & string], key: keyof T & string, object: T) => value is S
): S | undefined
export function findObject<T extends object>(
  object: T,
  predicate: (value: T[keyof T & string], key: keyof T & string, object: T) => boolean
): T[keyof T & string] | undefined
export function findObject<T extends object>(
  object: T,
  predicate: (value: T[keyof T & string], key: keyof T & string, object: T) => boolean
): T[keyof T & string] | undefined {
  return findEntries(pairsOfObject(object), (value, key) => {
    return predicate(value, key, object)
  })
}
