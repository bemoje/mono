import { callForm } from './internal/callForm'
import { findIndicesInArray } from './core/findIndicesInArray'
import { findIndicesInAsyncIterable } from './core/findIndicesInAsyncIterable'
import { findIndicesInIterable } from './core/findIndicesInIterable'

const FORMS = {
  array: findIndicesInArray,
}

/**
 * Every index the predicate holds for, ascending, or `[]`. For an array. `findIndices.iterable` and `findIndices.asyncIterable` take those.
 */
export function findIndices<T>(
  array: readonly T[],
  predicate: (value: T, index: number, array: readonly T[]) => boolean
): number[]
export function findIndices(collection: object, ...rest: unknown[]): unknown {
  return callForm('findIndices', FORMS, collection, rest)
}
findIndices.iterable = findIndicesInIterable
findIndices.asyncIterable = findIndicesInAsyncIterable
