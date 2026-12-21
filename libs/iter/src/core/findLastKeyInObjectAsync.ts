import { findLastInArrayAsync } from './findLastInArrayAsync'
import { pairsOfObject } from '../internal/pairsOfObject'

/**
 * The last own string key whose value the predicate holds for, or `undefined`. Concurrency as in
 * `findLastInArrayAsync`.
 */
export async function findLastKeyInObjectAsync<T extends object>(
  object: T,
  predicate: (value: T[keyof T & string], key: keyof T & string, object: T) => boolean | PromiseLike<boolean>,
  options?: { concurrency?: number }
): Promise<(keyof T & string) | undefined> {
  const pair = await findLastInArrayAsync(
    pairsOfObject(object),
    ([key, value]) => {
      return predicate(value, key, object)
    },
    options
  )
  return pair?.[0]
}
