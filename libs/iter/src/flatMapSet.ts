import { flatMapIterable } from './flatMapIterable'

/**
 * Maps each value to several. Values that are the same become one.
 */
export function flatMapSet<T, R>(
  set: ReadonlySet<T>,
  mapper: (value: T, key: T, set: ReadonlySet<T>) => Iterable<R>
): Set<R> {
  return new Set(
    flatMapIterable(set, (value) => {
      return mapper(value, value, set)
    })
  )
}
