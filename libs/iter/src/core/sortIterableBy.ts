import { sortArrayBy } from './sortArrayBy'

/**
 * The values in an array, ordered by what the selector gives, called once for each. As `sortArrayBy`.
 */
export function sortIterableBy<T>(
  iterable: Iterable<T>,
  rank: (value: T, index: number) => number | string | bigint | Date
): T[] {
  return sortArrayBy(Array.from(iterable), (value, index) => {
    return rank(value, index)
  })
}
