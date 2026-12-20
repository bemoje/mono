import { filterEntriesKeysAsync } from './filterEntriesKeysAsync'
import { objectOf } from './internal/objectOf'
import { pairsOfObject } from './internal/pairsOfObject'

/**
 * Keeps the own string-keyed properties whose key the predicate holds for. `ctx.stop()` as in `filterArrayAsync`.
 */
export async function filterObjectKeysAsync<T extends object>(
  object: T,
  predicate: (
    key: keyof T & string,
    value: T[keyof T & string],
    object: T,
    ctx: { stop: () => void }
  ) => boolean | PromiseLike<boolean>,
  options?: { concurrency?: number }
): Promise<{ [K in keyof T]?: T[K] }> {
  const pairs = await filterEntriesKeysAsync(
    pairsOfObject(object),
    (key, value, _entries, ctx) => {
      return predicate(key, value, object, ctx)
    },
    options
  )
  return objectOf(pairs) as Partial<T>
}
