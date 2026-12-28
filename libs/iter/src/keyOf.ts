import { KINDS } from './internal/KINDS'
import { keyHolding } from './internal/keyHolding'
import { kindOf } from './internal/kindOf'

/**
 * The first key that holds the value, or `undefined`. For a Map or a plain object.
 */
export function keyOf<K, V>(map: ReadonlyMap<K, V>, value: V): K | undefined
export function keyOf<T extends object>(
  object: T & { [Symbol.iterator]?: never },
  value: T[keyof T & string]
): (keyof T & string) | undefined
export function keyOf(collection: object, value: unknown): unknown {
  const kind = kindOf('keyOf', keyOf, collection, [KINDS.map, KINDS.object])
  return keyHolding(kind.pairs(collection), value)
}
