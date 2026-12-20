import { findEntriesAsync } from './findEntriesAsync'
import { pairsOfObject } from './internal/pairsOfObject'

/**
 * The first own string-keyed value the predicate holds for, or `undefined`. Concurrency as in `findArrayAsync`.
 */
export async function findObjectAsync<T extends object>(
  object: T,
  predicate: (value: T[keyof T & string], key: keyof T & string, object: T) => boolean | PromiseLike<boolean>,
  options?: { concurrency?: number }
): Promise<T[keyof T & string] | undefined> {
  return await findEntriesAsync(
    pairsOfObject(object),
    (value, key) => {
      return predicate(value, key, object)
    },
    options
  )
}
