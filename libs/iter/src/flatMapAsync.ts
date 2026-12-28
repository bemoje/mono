import type { AnyOnly } from './internal/AnyOnly'
import type { Callback } from './internal/Callback'
import type { ElementOf } from './internal/ElementOf'
import type { ObjectKey } from '@bemoje/types/ObjectKey'
import type { ObjectValue } from '@bemoje/types/ObjectValue'
import type { ObjectOfPairs } from './internal/ObjectOfPairs'
import type { Pair } from './internal/Pair'
import type { PairOf } from './internal/PairOf'
import type { PlainObject } from './internal/PlainObject'
import { KINDS } from './internal/KINDS'
import { flatMapArrayAsync } from './core/flatMapArrayAsync'
import { flatMapIterableAsync } from './core/flatMapIterableAsync'
import { kindOf } from './internal/kindOf'
import { onPair } from './internal/onPair'

/**
 * A new collection of everything the awaited mapper gives for each value: pairs for a Map and an object. A string that it gives is one value. For an array, a Map, a Set or a plain object, whose symbol keys are left out. `flatMapAsync.iterable` takes that, lazily, one at a time.
 */
export function flatMapAsync<T>(
  collection: AnyOnly<T>,
  mapper: Callback,
  options?: { concurrency?: number }
): Promise<T>
export function flatMapAsync<T, R extends Iterable<unknown> | PromiseLike<Iterable<unknown>>>(
  array: readonly T[],
  mapper: (value: T, index: number, array: readonly T[]) => R,
  options?: { concurrency?: number }
): Promise<ElementOf<R>[]>
export function flatMapAsync<K, V, R extends Iterable<Pair> | PromiseLike<Iterable<Pair>>>(
  map: ReadonlyMap<K, V>,
  mapper: (value: V, key: K, map: ReadonlyMap<K, V>) => R,
  options?: { concurrency?: number }
): Promise<Map<PairOf<R>[0], PairOf<R>[1]>>
export function flatMapAsync<T, R extends Iterable<unknown> | PromiseLike<Iterable<unknown>>>(
  set: ReadonlySet<T>,
  mapper: (value: T, key: T, set: ReadonlySet<T>) => R,
  options?: { concurrency?: number }
): Promise<Set<ElementOf<R>>>
export function flatMapAsync<
  T extends object,
  K2 extends PropertyKey,
  R extends Iterable<readonly [K2, unknown]> | PromiseLike<Iterable<readonly [K2, unknown]>>,
>(
  object: PlainObject<T>,
  mapper: (value: ObjectValue<T>, key: ObjectKey<T>, object: T) => R,
  options?: { concurrency?: number }
): Promise<ObjectOfPairs<PairOf<R>>>
export async function flatMapAsync(
  collection: object,
  mapper: Callback,
  options?: { concurrency?: number }
): Promise<unknown> {
  const kind = kindOf('flatMapAsync', flatMapAsync, collection)
  if (kind === KINDS.array) {
    return await flatMapArrayAsync(collection as unknown[], mapper, options)
  }
  const mapped = await flatMapArrayAsync(Array.from(kind.pairs(collection)), onPair(mapper, collection), options)
  // The mapper gives values for a Set, pairs for a Map and an object
  return kind === KINDS.set ? new Set(mapped) : kind.of(mapped as Pair[])
}
flatMapAsync.iterable = flatMapIterableAsync
