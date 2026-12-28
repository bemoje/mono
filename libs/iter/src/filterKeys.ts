import type { AnyOnly } from './internal/AnyOnly'
import type { Callback } from './internal/Callback'
import type { ObjectKey } from '@bemoje/types/ObjectKey'
import type { ObjectValue } from '@bemoje/types/ObjectValue'
import type { PlainObject } from './internal/PlainObject'
import type { Subset } from './internal/Subset'
import { KINDS } from './internal/KINDS'
import { filterIterable } from './core/filterIterable'
import { kindOf } from './internal/kindOf'
import { onPairKey } from './internal/onPairKey'

/**
 * Keeps the entries whose key the predicate holds for. A type guard narrows the keys. For a Map or a plain object, whose symbol keys are left out.
 */
export function filterKeys<T>(collection: AnyOnly<T>, predicate: Callback): T
export function filterKeys<K, V, K2 extends K>(
  map: ReadonlyMap<K, V>,
  predicate: (key: K, value: V, map: ReadonlyMap<K, V>) => key is K2
): Map<K2, V>
export function filterKeys<K, V>(
  map: ReadonlyMap<K, V>,
  predicate: (key: K, value: V, map: ReadonlyMap<K, V>) => boolean
): Map<K, V>
export function filterKeys<T extends object, K2 extends ObjectKey<T>>(
  object: PlainObject<T>,
  predicate: (key: ObjectKey<T>, value: ObjectValue<T>, object: T) => key is K2
): PickKeys<T, K2>
export function filterKeys<T extends object>(
  object: PlainObject<T>,
  predicate: (key: ObjectKey<T>, value: ObjectValue<T>, object: T) => boolean
): Subset<T>
export function filterKeys(collection: object, predicate: Callback): unknown {
  const kind = kindOf('filterKeys', filterKeys, collection, [KINDS.map, KINDS.object])
  return kind.of(filterIterable(kind.pairs(collection), onPairKey(predicate, collection)))
}

/** `Pick` by the string of a key. A record may lack each key that is named. */
type PickKeys<T, K2 extends string> = [AnyKeyOf<Exclude<keyof T, symbol>>] extends [never]
  ? { [K in keyof T as `${Exclude<K, symbol>}` extends K2 ? K : never]: T[K] }
  : Subset<{ [K in K2]: ObjectValue<T> }>

/** Those of the keys that stand for any number of keys: `string`, `number` and a pattern as `x${string}`. */
type AnyKeyOf<K extends PropertyKey> = K extends unknown
  ? Record<never, never> extends Record<K, 1>
    ? K
    : never
  : never
