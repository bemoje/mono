import { everyEntriesAsync } from './everyEntriesAsync'
import { pairsOfObject } from './internal/pairsOfObject'

/**
 * Whether the predicate holds for every own string-keyed property. Concurrency as in `everyArrayAsync`.
 */
export async function everyObjectAsync<T extends object>(
  object: T,
  predicate: (value: T[keyof T & string], key: keyof T & string, object: T) => boolean | PromiseLike<boolean>,
  options?: { concurrency?: number }
): Promise<boolean> {
  return await everyEntriesAsync(
    pairsOfObject(object),
    (value, key) => {
      return predicate(value, key, object)
    },
    options
  )
}
