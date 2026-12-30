import type { AnyOnly } from './internal/AnyOnly'
import type { PlainObject } from './internal/PlainObject'
import type { WithoutSymbolKeys } from './internal/WithoutSymbolKeys'
import { KINDS } from './internal/KINDS'
import { kindOf } from './internal/kindOf'
import { reverseAsyncIterable } from './core/reverseAsyncIterable'
import { reverseIterable } from './core/reverseIterable'

/**
 * A new collection in the opposite order. The whole-number keys of an object stay first, ascending: the language puts them there. For an array, a Map, a Set or a plain object, whose symbol keys are left out. It has a form for an iterable and one for an async iterable.
 */
export function reverse<T>(collection: AnyOnly<T>): T
export function reverse<T>(array: readonly T[]): T[]
export function reverse<K, V>(map: ReadonlyMap<K, V>): Map<K, V>
export function reverse<T>(set: ReadonlySet<T>): Set<T>
export function reverse<T extends object>(object: PlainObject<T>): WithoutSymbolKeys<T>
export function reverse(collection: object): unknown {
  const kind = kindOf('reverse', reverse, collection)
  return kind === KINDS.array
    ? (collection as unknown[]).toReversed()
    : kind.of(reverseIterable(kind.pairs(collection)))
}
reverse.iterable = reverseIterable
reverse.asyncIterable = reverseAsyncIterable
