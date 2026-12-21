import { findInIterable } from './findInIterable'
import { pairsOfObject } from '../internal/pairsOfObject'

/**
 * The first own string key whose value the predicate holds for, or `undefined`.
 */
export function findKeyInObject<T extends object>(
  object: T,
  predicate: (value: T[keyof T & string], key: keyof T & string, object: T) => boolean
): (keyof T & string) | undefined {
  const pair = findInIterable(pairsOfObject(object), ([key, value]) => {
    return predicate(value, key, object)
  })
  return pair?.[0]
}
