import { groupOf } from '../internal/groupOf'

/**
 * Maps each value to several, a string being one value, and gives them one after another, lazily.
 */
export function* flatMapIterable<T, R>(
  iterable: Iterable<T>,
  mapper: (value: T, index: number) => Iterable<R>
): IteratorObject<R, undefined> {
  let index = 0
  for (const value of iterable) {
    yield* groupOf(mapper(value, index++))
  }
}
