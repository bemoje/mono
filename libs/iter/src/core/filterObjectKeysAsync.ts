import { filterArrayAsync } from './filterArrayAsync'
import { objectOf } from '../internal/objectOf'
import { pairsOfObject } from '../internal/pairsOfObject'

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
): Promise<Partial<T>> {
  const pairs = await filterArrayAsync(
    pairsOfObject(object),
    ([key, value], _index, _pairs, ctx) => {
      return predicate(key, value, object, ctx)
    },
    options
  )
  return objectOf(pairs) as Partial<T>
}
