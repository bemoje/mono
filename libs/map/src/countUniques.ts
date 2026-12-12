import { MultiSet } from 'mnemonist'
import { reduce } from 'iter-tools'
import { sortByValues } from './sortByValues'

/**
 * Count unique occurrences of values in an iterable, returning a Map of each value to its count, sorted by count
 * descending.
 */
export function countUniques<V>(input: Iterable<V>): Map<V, number> {
  return sortByValues<Map<V, number>, V, number>(
    new Map(
      reduce(
        new MultiSet<V>(), //
        (acc, imp) => {
          return acc.add(imp)
        },
        input
      ).multiplicities()
    ),
    (a, b) => {
      return b - a
    }
  )
}
