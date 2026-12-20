import { forEachInEntriesAsync } from './forEachInEntriesAsync'
import { pairsOfObject } from '../internal/pairsOfObject'

/**
 * Runs the callback for each own string-keyed property. `ctx.stop()` as in `forEachInArrayAsync`.
 */
export async function forEachInObjectAsync<T extends object>(
  object: T,
  callback: (value: T[keyof T & string], key: keyof T & string, object: T, ctx: { stop: () => void }) => unknown,
  options?: { concurrency?: number }
): Promise<void> {
  await forEachInEntriesAsync(
    pairsOfObject(object),
    (value, key, _entries, ctx) => {
      return callback(value, key, object, ctx)
    },
    options
  )
}
