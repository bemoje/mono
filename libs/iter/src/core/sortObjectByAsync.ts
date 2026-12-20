import { objectOf } from '../internal/objectOf'
import { pairsOfObject } from '../internal/pairsOfObject'
import { sortEntriesByAsync } from './sortEntriesByAsync'

/**
 * The own string-keyed properties ordered by what the selector gives, awaited once for each. As `sortArrayByAsync`.
 * Keys that look like whole numbers still come first, in rising order: the language orders them so.
 */
export async function sortObjectByAsync<T extends object>(
  object: T,
  rank: (
    value: T[keyof T & string],
    key: keyof T & string,
    object: T
  ) => number | string | bigint | Date | PromiseLike<number | string | bigint | Date>,
  options?: { concurrency?: number }
): Promise<T> {
  const pairs = await sortEntriesByAsync(
    pairsOfObject(object),
    (value, key) => {
      return rank(value, key, object)
    },
    options
  )
  return objectOf(pairs) as T
}
