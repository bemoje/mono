import { filterEntries } from './filterEntries'
import { objectOf } from './internal/objectOf'
import { pairsOfObject } from './internal/pairsOfObject'

/**
 * Keeps the own string-keyed properties whose value the predicate holds for. A type guard narrows each value by its own type.
 */
export function filterObject<T extends object, V2 extends T[keyof T & string]>(
  object: T,
  predicate: (value: T[keyof T & string], key: keyof T & string, object: T) => value is V2
): { [K in keyof T & string]?: T[K] & V2 }
export function filterObject<T extends object>(
  object: T,
  predicate: (value: T[keyof T & string], key: keyof T & string, object: T) => boolean
): { [K in keyof T]?: T[K] }
export function filterObject<T extends object>(
  object: T,
  predicate: (value: T[keyof T & string], key: keyof T & string, object: T) => boolean
): { [K in keyof T]?: T[K] } {
  const pairs = filterEntries(pairsOfObject(object), (value, key) => {
    return predicate(value, key, object)
  })
  return objectOf(pairs) as Partial<T>
}
