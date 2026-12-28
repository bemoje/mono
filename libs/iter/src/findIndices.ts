import type { Callback } from './internal/Callback'
import { KINDS } from './internal/KINDS'
import { findIndicesInArray } from './core/findIndicesInArray'
import { findIndicesInAsyncIterable } from './core/findIndicesInAsyncIterable'
import { findIndicesInIterable } from './core/findIndicesInIterable'
import { kindOf } from './internal/kindOf'

/**
 * Every index the predicate holds for, ascending, or `[]`. A hole is visited, as `undefined`. For an array. `findIndices.iterable` and `findIndices.asyncIterable` take those, lazily, one value at a time.
 */
export function findIndices<T>(
  array: readonly T[],
  predicate: (value: T, index: number, array: readonly T[]) => boolean
): number[]
export function findIndices(collection: object, predicate: Callback): unknown {
  kindOf('findIndices', findIndices, collection, [KINDS.array])
  return findIndicesInArray(collection as unknown[], predicate)
}
findIndices.iterable = findIndicesInIterable
findIndices.asyncIterable = findIndicesInAsyncIterable
