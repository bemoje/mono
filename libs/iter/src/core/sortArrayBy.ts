import type { SortKeys } from '../types/SortKeys'
import { rankColumnOf } from '../internal/rankColumnOf'
import { resolveSortKey } from '../internal/resolveSortKey'
import { sortByRankColumns } from '../internal/sortByRankColumns'

/**
 * The values in a new array, ordered by what the keys give, each selector called once for each value. A later key
 * orders the values that the earlier ones rank the same; values that all rank the same keep their order. A key is
 * a selector or the name of a property of the value, alone or in an object with its order: with no method the
 * ranks are compared by their strings, as `Array.prototype.toSorted` does. A hole, no selector called for it,
 * comes last as `undefined`.
 */
export function sortArrayBy<T>(
  array: readonly T[],
  ...keys: SortKeys<[value: T, index: number, array: readonly T[]]>
): T[] {
  const columns = keys.map((key) => {
    const { by, order } = resolveSortKey(key)
    const ranks = array.map((value, index) => {
      return by(value, index, array)
    })
    return rankColumnOf(ranks, order)
  })
  return sortByRankColumns(array, columns)
}
