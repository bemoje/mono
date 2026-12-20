import { findLastInEntries } from './findLastInEntries'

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
  return findLastInEntries(set.entries(), (value) => {
    return predicate(value, value, set)
  })
}
