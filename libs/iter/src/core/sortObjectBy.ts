import type { SortKeys } from '../internal/SortKeys'
import { adaptSortKeys } from '../internal/adaptSortKeys'
import { objectOf } from '../internal/objectOf'
import { pairsOfObject } from '../internal/pairsOfObject'
import { sortArrayBy } from './sortArrayBy'

/**
 * The own string-keyed properties ordered by what the selectors give, each called once for each property. As
 * `sortArrayBy`. Keys that look like whole numbers still come first, in rising order: the language orders them so.
 */
export function sortObjectBy<T extends object>(
  object: T,
  ...keys: SortKeys<[value: T[keyof T & string], key: keyof T & string, object: T]>
): T {
  const keysOfPairs = adaptSortKeys(keys, (by) => {
    return ([key, value]: [keyof T & string, T[keyof T & string]]) => {
      return by(value, key, object)
    }
  })
  return objectOf(sortArrayBy(pairsOfObject(object), ...keysOfPairs)) as T
}
