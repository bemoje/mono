import type { AnyOnly } from './internal/AnyOnly'
import type { Callback } from './internal/Callback'
import type { ObjectKey } from '@bemoje/types/ObjectKey'
import type { ObjectValue } from '@bemoje/types/ObjectValue'
import type { PlainObject } from './internal/PlainObject'
import { KINDS } from './internal/KINDS'
import { kindOf } from './internal/kindOf'
import { onPair } from './internal/onPair'
import { someInAsyncIterable } from './core/someInAsyncIterable'
import { someInIterable } from './core/someInIterable'

/**
 * Whether the predicate holds for any value. For an array, a Map, a Set or a plain object. It has a form for an iterable and one for an async iterable.
 */
export function some<T>(collection: AnyOnly<T>, predicate: Callback): boolean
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
  object: PlainObject<T>,
  predicate: (value: ObjectValue<T>, key: ObjectKey<T>, object: T) => boolean
): boolean
export function some(collection: object, predicate: Callback): unknown {
  const kind = kindOf('some', some, collection)
  return kind === KINDS.array
    ? (collection as unknown[]).some(predicate)
    : someInIterable(kind.pairs(collection), onPair(predicate, collection))
}
some.iterable = someInIterable
some.asyncIterable = someInAsyncIterable
