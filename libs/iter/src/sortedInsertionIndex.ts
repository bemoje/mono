import type { Callback } from './internal/Callback'
import type { Sortable } from './types/Sortable'
import { KINDS } from './internal/KINDS'
import { compareValues } from './internal/compareValues'
import { kindOf } from './internal/kindOf'

/**
 * The index at which a value goes into a sorted array to keep it sorted, after the values equal to it: a binary search. The array is in the order that `sort` gives with the same comparator, or with none: `undefined` last, and a number, a bigint, a Date or an object needs a comparator. For an array.
 */
export function sortedInsertionIndex<T>(array: readonly T[], value: T, compare: (a: T, b: T) => number): number
export function sortedInsertionIndex<T>(
  array: readonly T[] & readonly Sortable[],
  value: T,
  compare?: (a: T, b: T) => number
): number
export function sortedInsertionIndex(
  collection: object,
  value: unknown,
  compare: Callback = compareAsStrings
): unknown {
  kindOf('sortedInsertionIndex', sortedInsertionIndex, collection, [KINDS.array])
  const array = collection as unknown[]
  // as the native sort, which hands no `undefined` to the comparator
  if (value === undefined) {
    return array.length
  }
  let start = 0
  let end = array.length
  while (start < end) {
    const middle = start + Math.floor((end - start) / 2)
    const isAfterValue = array[middle] === undefined || compare(array[middle], value) > 0
    if (isAfterValue) {
      end = middle
    } else {
      start = middle + 1
    }
  }
  return start
}

function compareAsStrings(a: unknown, b: unknown): number {
  return compareValues(String(a), String(b))
}
