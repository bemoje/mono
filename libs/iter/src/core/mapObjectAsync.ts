import { mapArrayAsync } from './mapArrayAsync'
import { objectOf } from '../internal/objectOf'
import { pairsOfObject } from '../internal/pairsOfObject'

/**
 * Maps the value of each own string-keyed property and keeps its key, in the input's order.
 */
export async function mapObjectAsync<T extends object, R>(
  object: T,
  mapper: (value: T[keyof T & string], key: keyof T & string, object: T) => R | PromiseLike<R>,
  options?: { concurrency?: number }
): Promise<{ [K in keyof T & string]: R }> {
  const pairs = await mapArrayAsync(
    pairsOfObject(object),
    async ([key, value]): Promise<[keyof T & string, R]> => {
      return [key, await mapper(value, key, object)]
    },
    options
  )
  return objectOf(pairs)
}
