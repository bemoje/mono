import { findLastEntries } from './findLastEntries'

/**
 * The last value the predicate holds for, or `undefined`. A type guard narrows it.
 */
export function findLastSet<T, S extends T>(
  set: ReadonlySet<T>,
  predicate: (value: T, key: T, set: ReadonlySet<T>) => value is S
): S | undefined
export function findLastSet<T>(
  set: ReadonlySet<T>,
  predicate: (value: T, key: T, set: ReadonlySet<T>) => boolean
): T | undefined
export function findLastSet<T>(
  set: ReadonlySet<T>,
  predicate: (value: T, key: T, set: ReadonlySet<T>) => boolean
): T | undefined {
  return findLastEntries(set.entries(), (value) => {
    return predicate(value, value, set)
  })
}
