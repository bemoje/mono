import { findLastInEntriesAsync } from './findLastInEntriesAsync'
import { pairsOfObject } from '../internal/pairsOfObject'

/**
 * The last own string-keyed value the predicate holds for, or `undefined`. Concurrency as in `findLastInArrayAsync`.
 */
export async function findLastInObjectAsync<T extends object>(
  object: T,
  predicate: (value: T[keyof T & string], key: keyof T & string, object: T) => boolean | PromiseLike<boolean>,
  options?: { concurrency?: number }
): Promise<T[keyof T & string] | undefined> {
  return await findLastInEntriesAsync(
    pairsOfObject(object),
    (value, key) => {
      return predicate(value, key, object)
    },
    options
  )
}
