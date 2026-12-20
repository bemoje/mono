import { mapIterable } from './mapIterable'
import { objectOf } from '../internal/objectOf'
import { pairsOfObject } from '../internal/pairsOfObject'

/**
 * Maps the value of each own string-keyed property and keeps its key.
 */
export function mapObject<T extends object, R>(
  object: T,
  mapper: (value: T[keyof T & string], key: keyof T & string, object: T) => R
): { [K in keyof T & string]: R } {
  const pairs = mapIterable(pairsOfObject(object), ([key, value]): [keyof T & string, R] => {
    return [key, mapper(value, key, object)]
  })
  return objectOf(pairs)
}
