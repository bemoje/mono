import { objectOf } from '../internal/objectOf'
import { pairsOfObject } from '../internal/pairsOfObject'
import { sortEntriesKeys } from './sortEntriesKeys'

/**
 * The own string-keyed properties ordered by their keys, by the comparator, or as `toSorted` orders with none. Keys
 * that look like whole numbers still come first, in rising order: the language orders them so.
 */
export function sortObjectKeys<T extends object>(
  object: T,
  compare?: (a: keyof T & string, b: keyof T & string) => number
): T {
  return objectOf(sortEntriesKeys(pairsOfObject(object), compare)) as T
}
