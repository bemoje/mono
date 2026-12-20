import { pairsOfObject } from '../internal/pairsOfObject'
import { someInArrayAsync } from './someInArrayAsync'

/**
 * Whether the predicate holds for any own string-keyed property. Concurrency as in `someInArrayAsync`.
 */
export async function someInObjectAsync<T extends object>(
  object: T,
  predicate: (value: T[keyof T & string], key: keyof T & string, object: T) => boolean | PromiseLike<boolean>,
  options?: { concurrency?: number }
): Promise<boolean> {
  return await someInArrayAsync(
    pairsOfObject(object),
    ([key, value]) => {
      return predicate(value, key, object)
    },
    options
  )
}
