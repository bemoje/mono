import { forEachEntriesAsync } from './forEachEntriesAsync'
import { pairsOfObject } from './internal/pairsOfObject'

/**
 * Runs the callback for each own string-keyed property. `ctx.stop()` as in `forEachArrayAsync`.
 */
export async function forEachObjectAsync<T extends object>(
  object: T,
  callback: (
    value: T[keyof T & string],
    key: keyof T & string,
    object: T,
    ctx: { stop: () => void }
  ) => void | PromiseLike<void>,
  options?: { concurrency?: number }
): Promise<void> {
  await forEachEntriesAsync(
    pairsOfObject(object),
    (value, key, _entries, ctx) => {
      return callback(value, key, object, ctx)
    },
    options
  )
}
