import { someEntriesAsync } from './someEntriesAsync'
import { pairsOfObject } from './internal/pairsOfObject'

/**
 * Whether the predicate holds for any own string-keyed property. Concurrency as in `someArrayAsync`.
 */
export async function someObjectAsync<T extends object>(
  object: T,
  predicate: (value: T[keyof T & string], key: keyof T & string, object: T) => boolean | PromiseLike<boolean>,
  options?: { concurrency?: number }
): Promise<boolean> {
  return await someEntriesAsync(
    pairsOfObject(object),
    (value, key) => {
      return predicate(value, key, object)
    },
    options
  )
}
