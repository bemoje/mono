import type { ElementOf } from '../internal/ElementOf'
import { groupOf } from '../internal/groupOf'

/**
 * Maps each value to several, a string being one value, and gives them one after another, lazily, one at a time as they
 * are asked for. The mapper gets a value that is a promise as it is.
 */
export function flatMapIterableAsync<T, R extends Iterable<unknown> | PromiseLike<Iterable<unknown>>>(
  iterable: Iterable<T>,
  mapper: (value: T, index: number) => R
): AsyncIterableIterator<Awaited<ElementOf<R>>>
export async function* flatMapIterableAsync(
  iterable: Iterable<unknown>,
  mapper: (value: unknown, index: number) => Iterable<unknown> | PromiseLike<Iterable<unknown>>
): AsyncIterableIterator<unknown> {
  let index = 0
  for (const value of iterable) {
    yield* groupOf(await mapper(value, index++))
  }
}
