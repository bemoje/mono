import { findLastInArrayAsync } from './findLastInArrayAsync'
import { pairsOfObject } from '../internal/pairsOfObject'

/**
 * The last own string-keyed value the predicate holds for, or `undefined`. Concurrency as in `findLastInArrayAsync`.
 */
export async function findLastInObjectAsync<T extends object>(
  object: T,
  predicate: (value: T[keyof T & string], key: keyof T & string, object: T) => boolean | PromiseLike<boolean>,
  options?: { concurrency?: number }
): Promise<T[keyof T & string] | undefined> {
  const pair = await findLastInArrayAsync(
    pairsOfObject(object),
    ([key, value]) => {
      return predicate(value, key, object)
    },
    options
  )
  return pair?.[1]
}
