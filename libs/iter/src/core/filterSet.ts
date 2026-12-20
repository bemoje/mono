import { filterIterable } from './filterIterable'

/**
 * Keeps the values the predicate holds for. A type guard narrows them.
 */
export function filterSet<T, S extends T>(
  set: ReadonlySet<T>,
  predicate: (value: T, key: T, set: ReadonlySet<T>) => value is S
): Set<S>
export function filterSet<T>(
  set: ReadonlySet<T>,
  predicate: (value: T, key: T, set: ReadonlySet<T>) => boolean
): Set<T>
export function filterSet<T>(
  set: ReadonlySet<T>,
  predicate: (value: T, key: T, set: ReadonlySet<T>) => boolean
): Set<T> {
  return new Set(
    filterIterable(set, (value) => {
      return predicate(value, value, set)
    })
  )
}
