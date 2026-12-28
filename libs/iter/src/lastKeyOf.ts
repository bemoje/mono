import { KINDS } from './internal/KINDS'
import { keyHolding } from './internal/keyHolding'
import { kindOf } from './internal/kindOf'
import { reverseIterable } from './core/reverseIterable'

/**
 * The last key that holds the value, or `undefined`. For a Map or a plain object.
 */
export function lastKeyOf<K, V>(map: ReadonlyMap<K, V>, value: V): K | undefined
export function lastKeyOf<T extends object>(
  object: T & { [Symbol.iterator]?: never },
  value: T[keyof T & string]
): (keyof T & string) | undefined
export function lastKeyOf(collection: object, value: unknown): unknown {
  const kind = kindOf('lastKeyOf', lastKeyOf, collection, [KINDS.map, KINDS.object])
  return keyHolding(reverseIterable(kind.pairs(collection)), value)
}
