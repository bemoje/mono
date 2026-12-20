import { filterEntriesAsync } from './filterEntriesAsync'
import { objectOf } from './internal/objectOf'
import { pairsOfObject } from './internal/pairsOfObject'

/**
 * Keeps the own string-keyed properties whose value the predicate holds for. `ctx.stop()` as in `filterArrayAsync`.
 */
export async function filterObjectAsync<T extends object>(
  object: T,
  predicate: (
    value: T[keyof T & string],
    key: keyof T & string,
    object: T,
    ctx: { stop: () => void }
  ) => boolean | PromiseLike<boolean>,
  options?: { concurrency?: number }
): Promise<{ [K in keyof T]?: T[K] }> {
  const pairs = await filterEntriesAsync(
    pairsOfObject(object),
    (value, key, _entries, ctx) => {
      return predicate(value, key, object, ctx)
    },
    options
  )
  return objectOf(pairs) as Partial<T>
}
