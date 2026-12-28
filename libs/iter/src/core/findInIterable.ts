import { iteratorOf } from '../internal/iteratorOf'

/**
 * The first value the predicate holds for, or `undefined`. A type guard narrows it.
 */
export function findInIterable<T, S extends T>(
  iterable: Iterable<T>,
  predicate: (value: T, index: number) => value is S
): S | undefined
export function findInIterable<T>(
  iterable: Iterable<T>,
  predicate: (value: T, index: number) => boolean
): T | undefined
export function findInIterable<T>(
  iterable: Iterable<T>,
  predicate: (value: T, index: number) => boolean
): T | undefined {
  return iteratorOf(iterable).find(predicate)
}
