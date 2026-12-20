import { filterEntriesKeys } from './filterEntriesKeys'
import { objectOf } from './internal/objectOf'
import { pairsOfObject } from './internal/pairsOfObject'

/**
 * Keeps the own string-keyed properties whose key the predicate holds for. A type guard gives the keys of `K2`, which holds
 * when the guard is true for every key of `K2`, as an inferred guard is.
 */
export function filterObjectKeys<T extends object, K2 extends keyof T & string>(
  object: T,
  predicate: (key: keyof T & string, value: T[keyof T & string], object: T) => key is K2
): { [K in K2]: T[K] }
export function filterObjectKeys<T extends object>(
  object: T,
  predicate: (key: keyof T & string, value: T[keyof T & string], object: T) => boolean
): { [K in keyof T]?: T[K] }
export function filterObjectKeys<T extends object>(
  object: T,
  predicate: (key: keyof T & string, value: T[keyof T & string], object: T) => boolean
): { [K in keyof T]?: T[K] } {
  const pairs = filterEntriesKeys(pairsOfObject(object), (key, value) => {
    return predicate(key, value, object)
  })
  return objectOf(pairs) as Partial<T>
}
