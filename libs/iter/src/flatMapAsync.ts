import type { AnyOnly } from './internal/AnyOnly'
import type { Callback } from './internal/Callback'
import type { ObjectKey } from '@bemoje/types/ObjectKey'
import type { ObjectValue } from '@bemoje/types/ObjectValue'
import type { Pair } from './internal/Pair'
import type { PlainObject } from './internal/PlainObject'
import type { Subset } from './internal/Subset'
import { KINDS } from './internal/KINDS'
import { flatMapArrayAsync } from './core/flatMapArrayAsync'
import { flatMapIterableAsync } from './core/flatMapIterableAsync'
import { kindOf } from './internal/kindOf'
import { onPair } from './internal/onPair'

/**
 * A new collection of everything the awaited mapper gives for each value: pairs for a Map and an object. For an array, a Map, a Set or a plain object. `flatMapAsync.iterable` takes that.
 */
export function flatMapAsync<T>(
  collection: AnyOnly<T>,
  mapper: Callback,
  options?: { concurrency?: number }
): Promise<T>
export function flatMapAsync<T, R>(
  array: readonly T[],
  mapper: (value: T, index: number, array: readonly T[]) => Iterable<R> | PromiseLike<Iterable<R>>,
  options?: { concurrency?: number }
): Promise<R[]>
export function flatMapAsync<K, V, K2, V2>(
  map: ReadonlyMap<K, V>,
  mapper: (
    value: V,
    key: K,
    map: ReadonlyMap<K, V>
  ) => Iterable<readonly [K2, V2]> | PromiseLike<Iterable<readonly [K2, V2]>>,
  options?: { concurrency?: number }
): Promise<Map<K2, V2>>
export function flatMapAsync<T, R>(
  set: ReadonlySet<T>,
  mapper: (value: T, key: T, set: ReadonlySet<T>) => Iterable<R> | PromiseLike<Iterable<R>>,
  options?: { concurrency?: number }
): Promise<Set<R>>
export function flatMapAsync<T extends object, K2 extends PropertyKey, V2>(
  object: PlainObject<T>,
  mapper: (
    value: ObjectValue<T>,
    key: ObjectKey<T>,
    object: T
  ) => Iterable<readonly [K2, V2]> | PromiseLike<Iterable<readonly [K2, V2]>>,
  options?: { concurrency?: number }
): Promise<Subset<{ [K in K2]: V2 }>>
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
