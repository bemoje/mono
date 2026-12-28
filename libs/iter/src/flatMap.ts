import type { AnyOnly } from './internal/AnyOnly'
import type { Callback } from './internal/Callback'
import type { ObjectKey } from '@bemoje/types/ObjectKey'
import type { ObjectValue } from '@bemoje/types/ObjectValue'
import type { Pair } from './internal/Pair'
import type { PlainObject } from './internal/PlainObject'
import type { Subset } from './internal/Subset'
import { KINDS } from './internal/KINDS'
import { arrayOf } from './internal/arrayOf'
import { flatMapAsyncIterable } from './core/flatMapAsyncIterable'
import { flatMapIterable } from './core/flatMapIterable'
import { kindOf } from './internal/kindOf'
import { onPair } from './internal/onPair'

/**
 * A new collection of everything the mapper gives for each value: pairs for a Map and an object. A string that it gives is one value. For an array, a Map, a Set or a plain object, whose symbol keys are left out. `flatMap.iterable` and `flatMap.asyncIterable` take those, lazily, one value at a time.
 */
export function flatMap<T>(collection: AnyOnly<T>, mapper: Callback): T
export function flatMap<T, R>(
  array: readonly T[],
  mapper: (value: T, index: number, array: readonly T[]) => Iterable<R>
): R[]
export function flatMap<K, V, K2, V2>(
  map: ReadonlyMap<K, V>,
  mapper: (value: V, key: K, map: ReadonlyMap<K, V>) => Iterable<readonly [K2, V2]>
): Map<K2, V2>
export function flatMap<T, R>(
  set: ReadonlySet<T>,
  mapper: (value: T, key: T, set: ReadonlySet<T>) => Iterable<R>
): Set<R>
export function flatMap<T extends object, K2 extends PropertyKey, V2>(
  object: PlainObject<T>,
  mapper: (value: ObjectValue<T>, key: ObjectKey<T>, object: T) => Iterable<readonly [K2, V2]>
): Subset<{ [K in K2]: V2 }>
export function flatMap(collection: object, mapper: Callback): unknown {
  const kind = kindOf('flatMap', flatMap, collection)
  if (kind === KINDS.array) {
    return (collection as unknown[]).flatMap((value, index, array) => {
      return arrayOf(mapper(value, index, array))
    })
  }
  const mapped = flatMapIterable(kind.pairs(collection), onPair(mapper, collection))
  // The mapper gives values for a Set, pairs for a Map and an object
  return kind === KINDS.set ? new Set(mapped) : kind.of(mapped as Iterable<Pair>)
}
flatMap.iterable = flatMapIterable
flatMap.asyncIterable = flatMapAsyncIterable
