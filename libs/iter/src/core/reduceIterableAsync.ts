import { iteratorOf } from '../internal/iteratorOf'
import { reduceWithAsync } from '../internal/reduceWithAsync'

/**
 * Reduces, as `reduceAsync` does an array.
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
  const entries = iteratorOf(iterable).map((value, index): [number, T] => {
    return [index, value]
  })
  return await reduceWithAsync(entries, reducer, initial)
}
