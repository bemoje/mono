import type { Callback } from './internal/Callback'
import { KINDS } from './internal/KINDS'
import { findIndexInAsyncIterable } from './core/findIndexInAsyncIterable'
import { findIndexInIterable } from './core/findIndexInIterable'
import { kindOf } from './internal/kindOf'

/**
 * The first index the predicate holds for, or `-1`. For an array. `findIndex.iterable` and `findIndex.asyncIterable` take those.
 */
export function findIndex<T>(
  array: readonly T[],
  predicate: (value: T, index: number, array: readonly T[]) => boolean
): number
export function findIndex(collection: object, predicate: Callback): unknown {
  kindOf('findIndex', findIndex, collection, [KINDS.array])
  return (collection as unknown[]).findIndex(predicate)
}
findIndex.iterable = findIndexInIterable
findIndex.asyncIterable = findIndexInAsyncIterable
