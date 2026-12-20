import { findInIterable } from './findInIterable'

/**
 * The first value the predicate holds for, or `undefined`. A type guard narrows it.
 */
export function findInSet<T, S extends T>(
  set: ReadonlySet<T>,
  predicate: (value: T, key: T, set: ReadonlySet<T>) => value is S
): S | undefined
export function findInSet<T>(
  set: ReadonlySet<T>,
  predicate: (value: T, key: T, set: ReadonlySet<T>) => boolean
): T | undefined
export function findInSet<T>(
  set: ReadonlySet<T>,
  predicate: (value: T, key: T, set: ReadonlySet<T>) => boolean
): T | undefined {
  return findInIterable(set, (value) => {
    return predicate(value, value, set)
  })
}
