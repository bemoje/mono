import type { AnyOnly } from './internal/AnyOnly'
import type { Callback } from './internal/Callback'
import type { ObjectValue } from '@bemoje/types/ObjectValue'
import type { PlainObject } from './internal/PlainObject'
import type { Sortable } from './types/Sortable'
import type { WithValues } from './internal/WithValues'
import type { WithoutSymbolKeys } from './internal/WithoutSymbolKeys'
import { KINDS } from './internal/KINDS'
import { kindOf } from './internal/kindOf'
import { sortAsyncIterable } from './core/sortAsyncIterable'
import { sortIterable } from './core/sortIterable'
import { sortPairs } from './internal/sortPairs'

/**
 * A new collection in the order of the comparator, or as `Array.prototype.toSorted` with none, by the strings of the values: a number, a bigint, a Date or an object needs a comparator. `undefined` comes last. The whole-number keys of an object stay first, ascending: the language puts them there. For an array, a Map, a Set or a plain object, whose symbol keys are left out. It has a form for an iterable and one for an async iterable.
 */
export function sort<T>(collection: AnyOnly<T>, compare?: (a: NoInfer<T>, b: NoInfer<T>) => number): T
export function sort<T>(array: readonly T[], compare: (a: T, b: T) => number): T[]
export function sort<T>(array: readonly T[] & readonly Sortable[], compare?: (a: T, b: T) => number): T[]
export function sort<K, V>(map: ReadonlyMap<K, V>, compare: (a: V, b: V) => number): Map<K, V>
export function sort<K, V>(
  map: ReadonlyMap<K, V> & ReadonlyMap<unknown, Sortable>,
  compare?: (a: V, b: V) => number
): Map<K, V>
export function sort<T>(set: ReadonlySet<T>, compare: (a: T, b: T) => number): Set<T>
export function sort<T>(set: ReadonlySet<T> & ReadonlySet<Sortable>, compare?: (a: T, b: T) => number): Set<T>
export function sort<T extends object>(
  object: PlainObject<T>,
  compare: (a: ObjectValue<T>, b: ObjectValue<T>) => number
): WithoutSymbolKeys<T>
export function sort<T extends object>(
  object: PlainObject<T> & WithValues<T, Sortable>,
  compare?: (a: ObjectValue<T>, b: ObjectValue<T>) => number
): WithoutSymbolKeys<T>
export function sort(collection: object, compare?: Callback): unknown {
  const kind = kindOf('sort', sort, collection)
  if (kind === KINDS.array) {
    return (collection as unknown[]).toSorted(compare)
  }
  // A Set has no key to keep with its value, so it needs no pairs
  return kind === KINDS.set
    ? new Set(Array.from(collection as Set<unknown>).sort(compare))
    : kind.of(sortPairs(kind.pairs(collection), 1, compare))
}
sort.iterable = sortIterable
sort.asyncIterable = sortAsyncIterable
