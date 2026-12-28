import type { AnyOnly } from './internal/AnyOnly'
import type { Callback } from './internal/Callback'
import type { ObjectKey } from '@bemoje/types/ObjectKey'
import type { ObjectValue } from '@bemoje/types/ObjectValue'
import type { PlainObject } from './internal/PlainObject'
import { KINDS } from './internal/KINDS'
import { findInIterable } from './core/findInIterable'
import { kindOf } from './internal/kindOf'
import { onPair } from './internal/onPair'
import { reverseIterable } from './core/reverseIterable'

/**
 * The last key whose value the predicate holds for, or `undefined`. For a Map or a plain object.
 */
export function findLastKey<T>(collection: AnyOnly<T>, predicate: Callback): T
export function findLastKey<K, V>(
  map: ReadonlyMap<K, V>,
  predicate: (value: V, key: K, map: ReadonlyMap<K, V>) => boolean
): K | undefined
export function findLastKey<T extends object>(
  object: PlainObject<T>,
  predicate: (value: ObjectValue<T>, key: ObjectKey<T>, object: T) => boolean
): ObjectKey<T> | undefined
export function findLastKey(collection: object, predicate: Callback): unknown {
  const kind = kindOf('findLastKey', findLastKey, collection, [KINDS.map, KINDS.object])
  return findInIterable(reverseIterable(kind.pairs(collection)), onPair(predicate, collection))?.[0]
}
