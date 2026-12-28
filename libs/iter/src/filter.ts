import type { AnyOnly } from './internal/AnyOnly'
import type { Callback } from './internal/Callback'
import type { ObjectKey } from '@bemoje/types/ObjectKey'
import type { ObjectValue } from '@bemoje/types/ObjectValue'
import type { PlainObject } from './internal/PlainObject'
import type { Subset } from './internal/Subset'
import { KINDS } from './internal/KINDS'
import { filterAsyncIterable } from './core/filterAsyncIterable'
import { filterIterable } from './core/filterIterable'
import { kindOf } from './internal/kindOf'
import { onPair } from './internal/onPair'

/**
 * Keeps what the predicate holds for. A type guard narrows. For an array, a Map, a Set or a plain object, whose symbol keys are left out. `filter.iterable` and `filter.asyncIterable` take those, lazily, one value at a time.
 */
export function filter<T>(collection: AnyOnly<T>, predicate: Callback): T
export function filter<T, S extends T>(
  array: readonly T[],
  predicate: (value: T, index: number, array: readonly T[]) => value is S
): S[]
export function filter<T>(
  array: readonly T[],
  predicate: (value: T, index: number, array: readonly T[]) => boolean
): T[]
export function filter<K, V, V2 extends V>(
  map: ReadonlyMap<K, V>,
  predicate: (value: V, key: K, map: ReadonlyMap<K, V>) => value is V2
): Map<K, V2>
export function filter<K, V>(
  map: ReadonlyMap<K, V>,
  predicate: (value: V, key: K, map: ReadonlyMap<K, V>) => boolean
): Map<K, V>
export function filter<T, S extends T>(
  set: ReadonlySet<T>,
  predicate: (value: T, key: T, set: ReadonlySet<T>) => value is S
): Set<S>
export function filter<T>(
  set: ReadonlySet<T>,
  predicate: (value: T, key: T, set: ReadonlySet<T>) => boolean
): Set<T>
export function filter<T extends object, V2 extends ObjectValue<T>>(
  object: PlainObject<T>,
  predicate: (value: ObjectValue<T>, key: ObjectKey<T>, object: T) => value is V2
): Subset<{ [K in keyof T as [T[K] & V2] extends [never] ? never : Exclude<K, symbol>]: T[K] & V2 }>
export function filter<T extends object>(
  object: PlainObject<T>,
  predicate: (value: ObjectValue<T>, key: ObjectKey<T>, object: T) => boolean
): Subset<T>
export function filter(collection: object, predicate: Callback): unknown {
  const kind = kindOf('filter', filter, collection)
  return kind === KINDS.array
    ? (collection as unknown[]).filter(predicate)
    : kind.of(filterIterable(kind.pairs(collection), onPair(predicate, collection)))
}
filter.iterable = filterIterable
filter.asyncIterable = filterAsyncIterable
