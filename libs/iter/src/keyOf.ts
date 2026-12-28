import type { AnyOnly } from './internal/AnyOnly'
import type { ObjectKey } from '@bemoje/types/ObjectKey'
import type { ObjectValue } from '@bemoje/types/ObjectValue'
import type { PlainObject } from './internal/PlainObject'
import { KINDS } from './internal/KINDS'
import { keyHolding } from './internal/keyHolding'
import { kindOf } from './internal/kindOf'

/**
 * The first key that holds the value, compared with `===`, or `undefined`. For a Map or a plain object.
 */
export function keyOf<T>(collection: AnyOnly<T>, value: unknown): T
export function keyOf<K, V>(map: ReadonlyMap<K, V>, value: V): K | undefined
export function keyOf<T extends object>(object: PlainObject<T>, value: ObjectValue<T>): ObjectKey<T> | undefined
export function keyOf(collection: object, value: unknown): unknown {
  const kind = kindOf('keyOf', keyOf, collection, [KINDS.map, KINDS.object])
  return keyHolding(kind.pairs(collection), value)
}
