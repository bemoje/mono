import type { SortKeys } from '../internal/SortKeys'
import { adaptSortKeys } from '../internal/adaptSortKeys'
import { sortArrayBy } from './sortArrayBy'

/**
 * The values in an array, ordered by what the selectors give, each called once for each value. As `sortArrayBy`.
 */
export function sortIterableBy<T>(iterable: Iterable<T>, ...keys: SortKeys<[value: T, index: number]>): T[] {
  const keysOfValues = adaptSortKeys(keys, (by) => {
    return (value: T, index: number) => {
      return by(value, index)
    }
  })
  return sortArrayBy(Array.from(iterable), ...keysOfValues)
}
