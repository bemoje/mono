/**
 * The values of each, one after another, lazily.
 */
export function concatIterables<T>(...iterables: Iterable<T>[]): IteratorObject<T, undefined>
export function concatIterables<T extends unknown[]>(
  ...iterables: { [I in keyof T]: Iterable<T[I]> }
): IteratorObject<T[number], undefined>
export function* concatIterables(...iterables: Iterable<unknown>[]): IteratorObject<unknown, undefined> {
  for (const iterable of iterables) {
    yield* iterable
  }
}
