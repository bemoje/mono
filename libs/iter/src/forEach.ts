import type { Callback } from './internal/Callback'
import { KINDS } from './internal/KINDS'
import { forEachInAsyncIterable } from './core/forEachInAsyncIterable'
import { forEachInIterable } from './core/forEachInIterable'
import { kindOf } from './internal/kindOf'
import { onPair } from './internal/onPair'

/**
 * Calls the callback for each value. For an array, a Map, a Set or a plain object. `forEach.iterable` and `forEach.asyncIterable` take those.
 */
export function forEach<T>(
  array: readonly T[],
  callback: (value: T, index: number, array: readonly T[]) => void
): void
export function forEach<K, V>(
  map: ReadonlyMap<K, V>,
  callback: (value: V, key: K, map: ReadonlyMap<K, V>) => void
): void
export function forEach<T>(set: ReadonlySet<T>, callback: (value: T, key: T, set: ReadonlySet<T>) => void): void
export function forEach<T extends object>(
  object: T & { [Symbol.iterator]?: never },
  callback: (value: T[keyof T & string], key: keyof T & string, object: T) => void
): void
export function forEach(collection: object, callback: Callback): void {
  const kind = kindOf('forEach', forEach, collection)
  if (kind === KINDS.object) {
    forEachInIterable(kind.pairs(collection), onPair(callback, collection))
    return
  }
  // An array, a Map and a Set each have it
  ;(collection as unknown[]).forEach(callback)
}
forEach.iterable = forEachInIterable
forEach.asyncIterable = forEachInAsyncIterable
