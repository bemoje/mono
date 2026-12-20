import { findIterable } from './findIterable'

/**
 * The first value the predicate holds for, or `undefined`. A type guard narrows it.
 */
export function findSet<T, S extends T>(
  set: ReadonlySet<T>,
  predicate: (value: T, key: T, set: ReadonlySet<T>) => value is S
): S | undefined
export function findSet<T>(
  set: ReadonlySet<T>,
  predicate: (value: T, key: T, set: ReadonlySet<T>) => boolean
): T | undefined
export function findSet<T>(
  set: ReadonlySet<T>,
  predicate: (value: T, key: T, set: ReadonlySet<T>) => boolean
): T | undefined {
  return findIterable(set, (value) => {
    return predicate(value, value, set)
  })
}
