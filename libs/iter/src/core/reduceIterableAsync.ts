import { enumerate } from '../internal/enumerate'
import { reduceWithAsync } from '../internal/reduceWithAsync'

/**
 * Reduces to one value with an awaited reducer, one step after another.
 */
export function reduceIterableAsync<T>(
  iterable: Iterable<T>,
  reducer: (accumulator: T, value: T, index: number, ctx: { stop: () => void }) => T | PromiseLike<T>
): Promise<T>
export function reduceIterableAsync<T, R>(
  iterable: Iterable<T>,
  reducer: (accumulator: R, value: T, index: number, ctx: { stop: () => void }) => R | PromiseLike<R>,
  initial: R
): Promise<R>
export async function reduceIterableAsync<T, R>(
  iterable: Iterable<T>,
  reducer: (accumulator: R, value: T, index: number, ctx: { stop: () => void }) => R | PromiseLike<R>,
  ...initial: [] | [R]
): Promise<R> {
  return await reduceWithAsync(enumerate(iterable), reducer, initial)
}
