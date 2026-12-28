import type { AnyOnly } from './internal/AnyOnly'
import type { ObjectKey } from '@bemoje/types/ObjectKey'
import type { ObjectValue } from '@bemoje/types/ObjectValue'
import type { PlainObject } from './internal/PlainObject'
import { KINDS } from './internal/KINDS'
import { keyHolding } from './internal/keyHolding'
import { kindOf } from './internal/kindOf'
import { reverseIterable } from './core/reverseIterable'

/**
 * The last key that holds the value, compared with `===`, or `undefined`. For a Map or a plain object.
 */
export function lastKeyOf<T>(collection: AnyOnly<T>, value: unknown): T
export function lastKeyOf<K, V>(map: ReadonlyMap<K, V>, value: V): K | undefined
export function lastKeyOf<T extends object>(
  object: PlainObject<T>,
  value: ObjectValue<T>
): ObjectKey<T> | undefined
export function lastKeyOf(collection: object, value: unknown): unknown {
  const kind = kindOf('lastKeyOf', lastKeyOf, collection, [KINDS.map, KINDS.object])
  return keyHolding(reverseIterable(kind.pairs(collection)), value)
}
