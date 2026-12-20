import { someInEntriesAsync } from './someInEntriesAsync'
import { pairsOfObject } from '../internal/pairsOfObject'

/**
 * Whether the predicate holds for any own string-keyed property. Concurrency as in `someInArrayAsync`.
 */
export async function someInObjectAsync<T extends object>(
  object: T,
  predicate: (value: T[keyof T & string], key: keyof T & string, object: T) => boolean | PromiseLike<boolean>,
  options?: { concurrency?: number }
): Promise<boolean> {
  return await someInEntriesAsync(
    pairsOfObject(object),
    (value, key) => {
      return predicate(value, key, object)
    },
    options
  )
}
