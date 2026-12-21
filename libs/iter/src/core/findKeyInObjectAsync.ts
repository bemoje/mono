import { findInArrayAsync } from './findInArrayAsync'
import { pairsOfObject } from '../internal/pairsOfObject'

/**
 * The first own string key whose value the predicate holds for, or `undefined`. Concurrency as in `findInArrayAsync`.
 */
export async function findKeyInObjectAsync<T extends object>(
  object: T,
  predicate: (value: T[keyof T & string], key: keyof T & string, object: T) => boolean | PromiseLike<boolean>,
  options?: { concurrency?: number }
): Promise<(keyof T & string) | undefined> {
  const pair = await findInArrayAsync(
    pairsOfObject(object),
    ([key, value]) => {
      return predicate(value, key, object)
    },
    options
  )
  return pair?.[0]
}
