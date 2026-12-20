import { mapIterable } from './mapIterable'
import { objectOf } from '../internal/objectOf'
import { pairsOfObject } from '../internal/pairsOfObject'

/**
 * Maps the key of each own string-keyed property and keeps its value. A later property is over an earlier one of the
 * same new key.
 */
export function mapObjectKeys<T extends object, K2 extends PropertyKey>(
  object: T,
  mapper: (key: keyof T & string, value: T[keyof T & string], object: T) => K2
): { [K in K2]: T[keyof T & string] } {
  const pairs = mapIterable(pairsOfObject(object), ([key, value]): [K2, T[keyof T & string]] => {
    return [mapper(key, value, object), value]
  })
  return objectOf(pairs)
}
