import type { AnyOnly } from './internal/AnyOnly'
import type { Callback } from './internal/Callback'
import type { ObjectKey } from '@bemoje/types/ObjectKey'
import type { ObjectValue } from '@bemoje/types/ObjectValue'
import type { PlainObject } from './internal/PlainObject'
import { KINDS } from './internal/KINDS'
import { forEachInArrayAsync } from './core/forEachInArrayAsync'
import { forEachInIterableAsync } from './core/forEachInIterableAsync'
import { kindOf } from './internal/kindOf'
import { onPair } from './internal/onPair'

/**
 * Calls the awaited callback for each value. A callback can call for a stop, which keeps further ones from starting: with no concurrency limit all start at once, so after an `await` it stops nothing. For an array, a Map, a Set or a plain object. Its form for an iterable reads a value only when its callback can start.
 */
export function forEachAsync<T>(
  collection: AnyOnly<T>,
  callback: Callback,
  options?: { concurrency?: number }
): Promise<void>
export function forEachAsync<T>(
  array: readonly T[],
  callback: (value: T, index: number, array: readonly T[], ctx: { stop: () => void }) => unknown,
  options?: { concurrency?: number }
): Promise<void>
export function forEachAsync<K, V>(
  map: ReadonlyMap<K, V>,
  callback: (value: V, key: K, map: ReadonlyMap<K, V>, ctx: { stop: () => void }) => unknown,
  options?: { concurrency?: number }
): Promise<void>
export function forEachAsync<T>(
  set: ReadonlySet<T>,
  callback: (value: T, key: T, set: ReadonlySet<T>, ctx: { stop: () => void }) => unknown,
  options?: { concurrency?: number }
): Promise<void>
export function forEachAsync<T extends object>(
  object: PlainObject<T>,
  callback: (value: ObjectValue<T>, key: ObjectKey<T>, object: T, ctx: { stop: () => void }) => unknown,
  options?: { concurrency?: number }
): Promise<void>
export async function forEachAsync(
  collection: object,
  callback: Callback,
  options?: { concurrency?: number }
): Promise<void> {
  const kind = kindOf('forEachAsync', forEachAsync, collection)
  if (kind === KINDS.array) {
    await forEachInArrayAsync(collection as unknown[], callback, options)
    return
  }
  await forEachInArrayAsync(Array.from(kind.pairs(collection)), onPair(callback, collection), options)
}
forEachAsync.iterable = forEachInIterableAsync
