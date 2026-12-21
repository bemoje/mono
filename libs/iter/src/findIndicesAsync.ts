import { callForm } from './internal/callForm'
import { findIndicesInArrayAsync } from './core/findIndicesInArrayAsync'

const FORMS = {
  array: findIndicesInArrayAsync,
}

/**
 * Every index the awaited predicate holds for, ascending, or `[]`. All predicates run; `concurrency` caps how many at
 * once. For an array.
 */
export function findIndicesAsync<T>(
  array: readonly T[],
  predicate: (value: T, index: number, array: readonly T[]) => boolean | PromiseLike<boolean>,
  options?: { concurrency?: number }
): Promise<number[]>
export async function findIndicesAsync(collection: object, ...rest: unknown[]): Promise<unknown> {
  return await callForm('findIndicesAsync', FORMS, collection, rest)
}
