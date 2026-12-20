import { everyEntries } from './everyEntries'
import { pairsOfObject } from './internal/pairsOfObject'

/**
 * Whether the predicate holds for every own string-keyed property; `true` for none at all.
 */
export function everyObject<T extends object>(
  object: T,
  predicate: (value: T[keyof T & string], key: keyof T & string, object: T) => boolean
): boolean {
  return everyEntries(pairsOfObject(object), (value, key) => {
    return predicate(value, key, object)
  })
}
