import { callForm } from './internal/callForm'
import { sortAsyncIterable } from './core/sortAsyncIterable'
import { sortIterable } from './core/sortIterable'
import { sortMap } from './core/sortMap'
import { sortObject } from './core/sortObject'
import { sortSet } from './core/sortSet'

const FORMS = {
  array: (array: unknown[], compare?: never) => {
    return array.toSorted(compare)
  },
  map: sortMap,
  set: sortSet,
  object: sortObject,
}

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
export function sort(collection: object, ...rest: unknown[]): unknown {
  return callForm('sort', FORMS, collection, rest)
}
sort.iterable = sortIterable
sort.asyncIterable = sortAsyncIterable
