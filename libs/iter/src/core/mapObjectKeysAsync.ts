import { mapArrayAsync } from './mapArrayAsync'
import { objectOf } from '../internal/objectOf'
import { pairsOfObject } from '../internal/pairsOfObject'

/**
 * Maps the key of each own string-keyed property and keeps its value, in the input's order. A later property is over
 * an earlier one of the same new key.
 */
export async function mapObjectKeysAsync<T extends object, K2 extends PropertyKey>(
  object: T,
  mapper: (key: keyof T & string, value: T[keyof T & string], object: T) => K2 | PromiseLike<K2>,
  options?: { concurrency?: number }
): Promise<{ [K in K2]: T[keyof T & string] }> {
  const pairs = await mapArrayAsync(
    pairsOfObject(object),
    async ([key, value]): Promise<[K2, T[keyof T & string]]> => {
      return [await mapper(key, value, object), value]
    },
    options
  )
  return objectOf(pairs)
}
