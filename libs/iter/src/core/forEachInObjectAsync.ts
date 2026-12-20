import { forEachInArrayAsync } from './forEachInArrayAsync'
import { pairsOfObject } from '../internal/pairsOfObject'

/**
 * Runs the callback for each own string-keyed property. `ctx.stop()` as in `forEachInArrayAsync`.
 */
export async function forEachInObjectAsync<T extends object>(
  object: T,
  callback: (value: T[keyof T & string], key: keyof T & string, object: T, ctx: { stop: () => void }) => unknown,
  options?: { concurrency?: number }
): Promise<void> {
  await forEachInArrayAsync(
    pairsOfObject(object),
    ([key, value], _index, _pairs, ctx) => {
      return callback(value, key, object, ctx)
    },
    options
  )
}
