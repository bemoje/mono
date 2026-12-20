import { objectOf } from '../internal/objectOf'
import { pairsOfObject } from '../internal/pairsOfObject'
import { sortEntriesBy } from './sortEntriesBy'

/**
 * The own string-keyed properties ordered by what the selector gives, called once for each. As `sortArrayBy`. Keys
 * that look like whole numbers still come first, in rising order: the language orders them so.
 */
export function sortObjectBy<T extends object>(
  object: T,
  rank: (value: T[keyof T & string], key: keyof T & string, object: T) => number | string | bigint | Date
): T {
  const pairs = sortEntriesBy(pairsOfObject(object), (value, key) => {
    return rank(value, key, object)
  })
  return objectOf(pairs) as T
}
