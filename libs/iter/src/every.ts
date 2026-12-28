import type { Callback } from './internal/Callback'
import { KINDS } from './internal/KINDS'
import { everyInAsyncIterable } from './core/everyInAsyncIterable'
import { everyInIterable } from './core/everyInIterable'
import { kindOf } from './internal/kindOf'
import { onPair } from './internal/onPair'

/**
 * Whether the predicate holds for every value. For an array, a Map, a Set or a plain object. `every.iterable` and `every.asyncIterable` take those.
 */
export function every<T>(
  array: readonly T[],
  predicate: (value: T, index: number, array: readonly T[]) => boolean
): boolean
export function every<K, V>(
  map: ReadonlyMap<K, V>,
  predicate: (value: V, key: K, map: ReadonlyMap<K, V>) => boolean
): boolean
export function every<T>(
  set: ReadonlySet<T>,
  predicate: (value: T, key: T, set: ReadonlySet<T>) => boolean
): boolean
export function every<T extends object>(
  object: T & { [Symbol.iterator]?: never },
  predicate: (value: T[keyof T & string], key: keyof T & string, object: T) => boolean
): boolean
export function every(collection: object, predicate: Callback): unknown {
  const kind = kindOf('every', every, collection)
  return kind === KINDS.array
    ? (collection as unknown[]).every(predicate)
    : everyInIterable(kind.pairs(collection), onPair(predicate, collection))
}
every.iterable = everyInIterable
every.asyncIterable = everyInAsyncIterable
