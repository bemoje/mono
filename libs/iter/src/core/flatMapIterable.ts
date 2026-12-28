/**
 * Maps each value to several and gives them one after another, lazily.
 */
export function* flatMapIterable<T, R>(
  iterable: Iterable<T>,
  mapper: (value: T, index: number) => Iterable<R>
): IteratorObject<R, undefined> {
  let index = 0
  for (const value of iterable) {
    yield* mapper(value, index++)
  }
}
