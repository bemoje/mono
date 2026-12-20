import { pairsOfObject } from '../internal/pairsOfObject'
import { reduceWithAsync } from '../internal/reduceWithAsync'
import { reverseIterable } from './reverseIterable'

/**
 * As `reduceArrayAsync`, of the own string-keyed values, from the last to the first.
 */
export function reduceRightObjectAsync<T extends object>(
  object: T,
  reducer: (
    accumulator: T[keyof T & string],
    value: T[keyof T & string],
    key: keyof T & string,
    object: T,
    ctx: { stop: () => void }
    // eslint-disable-next-line @typescript-eslint/max-params
  ) => T[keyof T & string] | PromiseLike<T[keyof T & string]>
): Promise<T[keyof T & string]>
export function reduceRightObjectAsync<T extends object, R>(
  object: T,
  reducer: (
    accumulator: R,
    value: T[keyof T & string],
    key: keyof T & string,
    object: T,
    ctx: { stop: () => void }
    // eslint-disable-next-line @typescript-eslint/max-params
  ) => R | PromiseLike<R>,
  initial: R
): Promise<R>
export async function reduceRightObjectAsync<T extends object, R>(
  object: T,
  reducer: (
    accumulator: R,
    value: T[keyof T & string],
    key: keyof T & string,
    object: T,
    ctx: { stop: () => void }
    // eslint-disable-next-line @typescript-eslint/max-params
  ) => R | PromiseLike<R>,
  ...initial: [] | [R]
): Promise<R> {
  return await reduceWithAsync(
    reverseIterable(pairsOfObject(object)),
    (accumulator, value, key, ctx) => {
      return reducer(accumulator, value, key, object, ctx)
    },
    initial
  )
}
