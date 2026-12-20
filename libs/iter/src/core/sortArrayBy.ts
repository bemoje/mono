import { sortByRanks } from '../internal/sortByRanks'

/**
 * The values in a new array, ordered by what the selector gives, called once for each. Equal ranks keep their order; a
 * `NaN` rank, an invalid Date too, comes last.
 */
export function sortArrayBy<T>(
  array: readonly T[],
  rank: (value: T, index: number, array: readonly T[]) => number | string | bigint | Date
): T[] {
  const ranks = array.map((value, index) => {
    return rank(value, index, array)
  })
  return sortByRanks(array, ranks)
}
