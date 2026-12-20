import { findInIterable } from './findInIterable'
import { reverseIterable } from './reverseIterable'

/**
 * The last value the predicate holds for, or `undefined`. A type guard narrows it.
 */
export function findLastInSet<T, S extends T>(
  set: ReadonlySet<T>,
  predicate: (value: T, key: T, set: ReadonlySet<T>) => value is S
): S | undefined
export function findLastInSet<T>(
  set: ReadonlySet<T>,
  predicate: (value: T, key: T, set: ReadonlySet<T>) => boolean
): T | undefined
export function findLastInSet<T>(
  set: ReadonlySet<T>,
  predicate: (value: T, key: T, set: ReadonlySet<T>) => boolean
): T | undefined {
  return findInIterable(reverseIterable(set), (value) => {
    return predicate(value, value, set)
  })
}
