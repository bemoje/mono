import { presentEntries } from '../internal/presentEntries'
import { reduceWithAsync } from '../internal/reduceWithAsync'
import { reverseIterable } from './reverseIterable'

/**
 * As `reduceArrayAsync`, from the last value to the first.
 */
export function reduceRightArrayAsync<T>(
  array: readonly T[],
  reducer: (
    accumulator: T,
    value: T,
    index: number,
    array: readonly T[],
    ctx: { stop: () => void }
    // eslint-disable-next-line @typescript-eslint/max-params
  ) => T | PromiseLike<T>
): Promise<T>
export function reduceRightArrayAsync<T, R>(
  array: readonly T[],
  reducer: (
    accumulator: R,
    value: T,
    index: number,
    array: readonly T[],
    ctx: { stop: () => void }
    // eslint-disable-next-line @typescript-eslint/max-params
  ) => R | PromiseLike<R>,
  initial: R
): Promise<R>
export async function reduceRightArrayAsync<T, R>(
  array: readonly T[],
  reducer: (
    accumulator: R,
    value: T,
    index: number,
    array: readonly T[],
    ctx: { stop: () => void }
    // eslint-disable-next-line @typescript-eslint/max-params
  ) => R | PromiseLike<R>,
  ...initial: [] | [R]
): Promise<R> {
  return await reduceWithAsync(
    reverseIterable(presentEntries(array)),
    (accumulator, value, index, ctx) => {
      return reducer(accumulator, value, index, array, ctx)
    },
    initial
  )
}
