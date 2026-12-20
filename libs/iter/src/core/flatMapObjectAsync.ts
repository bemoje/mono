import { flatMapEntriesAsync } from './flatMapEntriesAsync'
import { objectOf } from '../internal/objectOf'
import { pairsOfObject } from '../internal/pairsOfObject'

/**
 * Maps each own string-keyed property to several properties, in the input's order. A later key is over an earlier one.
 */
export async function flatMapObjectAsync<T extends object, K2 extends PropertyKey, V2>(
  object: T,
  mapper: (
    value: T[keyof T & string],
    key: keyof T & string,
    object: T
  ) => Iterable<readonly [K2, V2]> | PromiseLike<Iterable<readonly [K2, V2]>>,
  options?: { concurrency?: number }
): Promise<{ [K in K2]: V2 }> {
  const pairs = await flatMapEntriesAsync(
    pairsOfObject(object),
    (value, key) => {
      return mapper(value, key, object)
    },
    options
  )
  return objectOf(pairs)
}
