import { someInEntries } from './someInEntries'
import { pairsOfObject } from '../internal/pairsOfObject'

/**
 * Whether the predicate holds for any own string-keyed property; `false` for none at all.
 */
export function someInObject<T extends object>(
  object: T,
  predicate: (value: T[keyof T & string], key: keyof T & string, object: T) => boolean
): boolean {
  return someInEntries(pairsOfObject(object), (value, key) => {
    return predicate(value, key, object)
  })
}
