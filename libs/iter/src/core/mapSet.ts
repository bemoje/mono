import { mapIterable } from './mapIterable'

/**
 * Maps each value. Values that map to the same one become one.
 */
export function mapSet<T, R>(set: ReadonlySet<T>, mapper: (value: T, key: T, set: ReadonlySet<T>) => R): Set<R> {
  return new Set(
    mapIterable(set, (value) => {
      return mapper(value, value, set)
    })
  )
}
