import toArray from 'iter-tools/methods/to-array'

/**
 * The values in a new array, ordered by the comparator, or as `toSorted` orders with none.
 */
export function sortIterable<T>(iterable: Iterable<T>, compare?: (a: T, b: T) => number): T[] {
  return toArray(iterable).sort(compare)
}
