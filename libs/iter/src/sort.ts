import type { Callback } from './internal/Callback'
import { KINDS } from './internal/KINDS'
import { kindOf } from './internal/kindOf'
import { sortAsyncIterable } from './core/sortAsyncIterable'
import { sortIterable } from './core/sortIterable'
import { sortPairs } from './internal/sortPairs'

/**
 * A new collection in the order of the comparator, or as `toSorted` with none. For an array, a Map, a Set or a plain object. `sort.iterable` and `sort.asyncIterable` take those.
 */
export function sort<T>(array: readonly T[], compare?: (a: T, b: T) => number): T[]
export function sort<K, V>(map: ReadonlyMap<K, V>, compare?: (a: V, b: V) => number): Map<K, V>
export function sort<T>(set: ReadonlySet<T>, compare?: (a: T, b: T) => number): Set<T>
export function sort<T extends object>(
  object: T & { [Symbol.iterator]?: never },
  compare?: (a: T[keyof T & string], b: T[keyof T & string]) => number
): T
export function sort(collection: object, compare?: Callback): unknown {
  const kind = kindOf('sort', sort, collection)
  if (kind === KINDS.array) {
    return (collection as unknown[]).toSorted(compare)
  }
  if (kind === KINDS.set) {
    // As an array: the native sort hands no `undefined` to the comparator
    return new Set(sortIterable(collection as Set<unknown>, compare))
  }
  return kind.of(sortPairs(kind.pairs(collection), 1, compare))
}
sort.iterable = sortIterable
sort.asyncIterable = sortAsyncIterable
