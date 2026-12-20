import { filterIterable } from './filterIterable'
import { objectOf } from '../internal/objectOf'
import { pairsOfObject } from '../internal/pairsOfObject'

/**
 * Keeps the own string-keyed properties whose value the predicate holds for. A type guard narrows each value by its own
 * type, and leaves out a key whose value can never pass.
 */
export function filterObject<T extends object, V2 extends T[keyof T & string]>(
  object: T,
  predicate: (value: T[keyof T & string], key: keyof T & string, object: T) => value is V2
): Partial<{ [K in keyof T & string as [T[K] & V2] extends [never] ? never : K]: T[K] & V2 }>
export function filterObject<T extends object>(
  object: T,
  predicate: (value: T[keyof T & string], key: keyof T & string, object: T) => boolean
): Partial<T>
export function filterObject<T extends object>(
  object: T,
  predicate: (value: T[keyof T & string], key: keyof T & string, object: T) => boolean
): Partial<T> {
  const pairs = filterIterable(pairsOfObject(object), ([key, value]) => {
    return predicate(value, key, object)
  })
  return objectOf(pairs) as Partial<T>
}
