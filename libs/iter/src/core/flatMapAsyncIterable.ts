import type { ElementOf } from '../internal/ElementOf'

/**
 * Maps each value to several and gives them one after another, lazily, one at a time as they are asked for.
 */
export function flatMapAsyncIterable<T, R extends Iterable<unknown> | PromiseLike<Iterable<unknown>>>(
  iterable: AsyncIterable<T>,
  mapper: (value: T, index: number) => R
): AsyncIterableIterator<Awaited<ElementOf<R>>>
export async function* flatMapAsyncIterable(
  iterable: AsyncIterable<unknown>,
  mapper: (value: unknown, index: number) => Iterable<unknown> | PromiseLike<Iterable<unknown>>
): AsyncIterableIterator<unknown> {
  let index = 0
  for await (const value of iterable) {
    yield* await mapper(value, index++)
  }
}
