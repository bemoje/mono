import { objectOf } from '../internal/objectOf'
import { pairsOfObject } from '../internal/pairsOfObject'
import { sortPairsByValue } from '../internal/sortPairsByValue'

/**
 * The own string-keyed properties ordered by their values, by the comparator, or as `toSorted` orders with none. Keys
 * that look like whole numbers still come first, in rising order: the language orders them so.
 */
export function sortObject<T extends object>(
  object: T,
  compare?: (a: T[keyof T & string], b: T[keyof T & string]) => number
): T {
  return objectOf(sortPairsByValue(pairsOfObject(object), compare)) as T
}
