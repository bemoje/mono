import { KINDS } from './internal/KINDS'
import { kindOf } from './internal/kindOf'

/**
 * A new array with the values at two indices swapped. For an array. Throws a RangeError for an index that is not in it: no index counts from the end.
 */
export function swap<T>(array: readonly T[], from: number, to: number): T[]
export function swap(collection: object, from: number, to: number): unknown {
  kindOf('swap', swap, collection, [KINDS.array])
  const array = collection as unknown[]
  assertIndexIn(array, from)
  assertIndexIn(array, to)
  return array.with(from, array[to]).with(to, array[from])
}

function assertIndexIn(array: readonly unknown[], index: number): void {
  if (!Number.isInteger(index) || index < 0 || index >= array.length) {
    throw new RangeError(`swap takes an index in the array, of length ${array.length}, got ${index}.`)
  }
}
