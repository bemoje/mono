import { pairsOfObject } from '../internal/pairsOfObject'
import { reduceWithAsync } from '../internal/reduceWithAsync'

/**
 * As `reduceArrayAsync`, of the own string-keyed values.
 */
export function reduceObjectAsync<T extends object>(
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
export function reduceObjectAsync<T extends object, R>(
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
export async function reduceObjectAsync<T extends object, R>(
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
    pairsOfObject(object),
    (accumulator, value, key, ctx) => {
      return reducer(accumulator, value, key, object, ctx)
    },
    initial
  )
}
