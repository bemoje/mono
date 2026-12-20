import { everyInEntriesAsync } from './everyInEntriesAsync'
import { pairsOfObject } from '../internal/pairsOfObject'

/**
 * Whether the predicate holds for every own string-keyed property. Concurrency as in `everyInArrayAsync`.
 */
export async function everyInObjectAsync<T extends object>(
  object: T,
  predicate: (value: T[keyof T & string], key: keyof T & string, object: T) => boolean | PromiseLike<boolean>,
  options?: { concurrency?: number }
): Promise<boolean> {
  return await everyInEntriesAsync(
    pairsOfObject(object),
    (value, key) => {
      return predicate(value, key, object)
    },
    options
  )
}
