import { findInIterable } from './findInIterable'
import { pairsOfObject } from '../internal/pairsOfObject'

/**
 * The first own string-keyed value the predicate holds for, or `undefined`. A type guard narrows it.
 */
export function findInObject<T extends object, S extends T[keyof T & string]>(
  object: T,
  predicate: (value: T[keyof T & string], key: keyof T & string, object: T) => value is S
): S | undefined
export function findInObject<T extends object>(
  object: T,
  predicate: (value: T[keyof T & string], key: keyof T & string, object: T) => boolean
): T[keyof T & string] | undefined
export function findInObject<T extends object>(
  object: T,
  predicate: (value: T[keyof T & string], key: keyof T & string, object: T) => boolean
): T[keyof T & string] | undefined {
  const pair = findInIterable(pairsOfObject(object), ([key, value]) => {
    return predicate(value, key, object)
  })
  return pair?.[1]
}
