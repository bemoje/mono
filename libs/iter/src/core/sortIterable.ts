import type { Sortable } from '../types/Sortable'

/**
 * The values in a new array, ordered by the comparator, or as `Array.prototype.toSorted` orders with none.
 */
export function sortIterable<T>(iterable: Iterable<T>, compare: (a: T, b: T) => number): T[]
export function sortIterable<T>(iterable: Iterable<T> & Iterable<Sortable>, compare?: (a: T, b: T) => number): T[]
export function sortIterable<T>(iterable: Iterable<T>, compare?: (a: T, b: T) => number): T[] {
  return Array.from(iterable).sort(compare)
}
