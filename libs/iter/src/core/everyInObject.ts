import { everyInIterable } from './everyInIterable'
import { pairsOfObject } from '../internal/pairsOfObject'

/**
 * Whether the predicate holds for every own string-keyed property; `true` for none at all.
 */
export function everyInObject<T extends object>(
  object: T,
  predicate: (value: T[keyof T & string], key: keyof T & string, object: T) => boolean
): boolean {
  return everyInIterable(pairsOfObject(object), ([key, value]) => {
    return predicate(value, key, object)
  })
}
