import type { SortKeys } from '../internal/SortKeys'
import { adaptSortKeys } from '../internal/adaptSortKeys'
import { sortIterableBy } from './sortIterableBy'

/**
 * The values ordered by what the selectors give, each called once for each value. As `sortArrayBy`.
 */
export function sortSetBy<T>(
  set: ReadonlySet<T>,
  ...keys: SortKeys<[value: T, key: T, set: ReadonlySet<T>]>
): Set<T> {
  const keysOfValues = adaptSortKeys(keys, (by) => {
    return (value: T) => {
      return by(value, value, set)
    }
  })
  return new Set(sortIterableBy(set, ...keysOfValues))
}
