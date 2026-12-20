import { everyInEntries } from './everyInEntries'
import { pairsOfObject } from '../internal/pairsOfObject'

/**
 * Whether the predicate holds for every own string-keyed property; `true` for none at all.
 */
export function everyInObject<T extends object>(
  object: T,
  predicate: (value: T[keyof T & string], key: keyof T & string, object: T) => boolean
): boolean {
  return everyInEntries(pairsOfObject(object), (value, key) => {
    return predicate(value, key, object)
  })
}
