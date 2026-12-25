/**
 * The values of each, sync or async, one after another, lazily, one at a time as they are asked for.
 */
export function concatAsyncIterables<T>(...iterables: (AsyncIterable<T> | Iterable<T>)[]): AsyncIterableIterator<T>
export function concatAsyncIterables<T extends unknown[]>(
  ...iterables: { [I in keyof T]: AsyncIterable<T[I]> | Iterable<T[I]> }
): AsyncIterableIterator<T[number]>
export async function* concatAsyncIterables(
  ...iterables: (AsyncIterable<unknown> | Iterable<unknown>)[]
): AsyncIterableIterator<unknown> {
  for (const iterable of iterables) {
    yield* iterable
  }
}
