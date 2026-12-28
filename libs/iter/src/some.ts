import type { Callback } from './internal/Callback'
import { KINDS } from './internal/KINDS'
import { kindOf } from './internal/kindOf'
import { onPair } from './internal/onPair'
import { someInAsyncIterable } from './core/someInAsyncIterable'
import { someInIterable } from './core/someInIterable'

/**
 * Whether the predicate holds for any value. For an array, a Map, a Set or a plain object. `some.iterable` and `some.asyncIterable` take those.
 */
export function some<T>(
  array: readonly T[],
  predicate: (value: T, index: number, array: readonly T[]) => boolean
): boolean
export function some<K, V>(
  map: ReadonlyMap<K, V>,
  predicate: (value: V, key: K, map: ReadonlyMap<K, V>) => boolean
): boolean
export function some<T>(
  set: ReadonlySet<T>,
  predicate: (value: T, key: T, set: ReadonlySet<T>) => boolean
): boolean
export function some<T extends object>(
  object: T & { [Symbol.iterator]?: never },
  predicate: (value: T[keyof T & string], key: keyof T & string, object: T) => boolean
): boolean
export function some(collection: object, predicate: Callback): unknown {
  const kind = kindOf('some', some, collection)
  return kind === KINDS.array
    ? (collection as unknown[]).some(predicate)
    : someInIterable(kind.pairs(collection), onPair(predicate, collection))
}
some.iterable = someInIterable
some.asyncIterable = someInAsyncIterable
