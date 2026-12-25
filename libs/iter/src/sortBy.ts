import type { SortKeys } from './internal/SortKeys'
import { callForm } from './internal/callForm'
import { sortArrayBy } from './core/sortArrayBy'
import { sortAsyncIterableBy } from './core/sortAsyncIterableBy'
import { sortIterableBy } from './core/sortIterableBy'
import { sortMapBy } from './core/sortMapBy'
import { sortObjectBy } from './core/sortObjectBy'
import { sortSetBy } from './core/sortSetBy'

const FORMS = {
  array: sortArrayBy,
  map: sortMapBy,
  set: sortSetBy,
  object: sortObjectBy,
}

/**
 * A new collection in the order of what the selectors give for each value: a later one orders the values that the earlier ones rank the same. A key is a selector or the name of a property of the value (`'name'`), alone or as `by` of `{ by, descending, numeric, natural, locale }`. With no method the ranks are compared by their strings, as `toSorted` does; `numeric` compares numbers, bigints and Dates by value, `natural` puts 'file2' before 'file10', `locale` compares strings as a locale does. For an array, a Map, a Set or a plain object. `sortBy.iterable` takes that, and `sortBy.asyncIterable` with one selector and an order.
 */
export function sortBy<T>(
  array: readonly T[],
  ...keys: SortKeys<[value: T, index: number, array: readonly T[]]>
): T[]
export function sortBy<K, V>(
  map: ReadonlyMap<K, V>,
  ...keys: SortKeys<[value: V, key: K, map: ReadonlyMap<K, V>]>
): Map<K, V>
export function sortBy<T>(set: ReadonlySet<T>, ...keys: SortKeys<[value: T, key: T, set: ReadonlySet<T>]>): Set<T>
export function sortBy<T extends object>(
  object: T & { [Symbol.iterator]?: never },
  ...keys: SortKeys<[value: T[keyof T & string], key: keyof T & string, object: T]>
): T
export function sortBy(collection: object, ...rest: unknown[]): unknown {
  return callForm(sortBy, FORMS, collection, rest)
}
sortBy.iterable = sortIterableBy
sortBy.asyncIterable = sortAsyncIterableBy
