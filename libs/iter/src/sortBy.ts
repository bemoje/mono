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
 * A new collection in the order of what the selector gives for each value. For an array, a Map, a Set or a plain object. `sortBy.iterable` and `sortBy.asyncIterable` take those.
 */
export function sortBy<T>(
  array: readonly T[],
  rank: (value: T, index: number, array: readonly T[]) => number | string | bigint | Date
): T[]
export function sortBy<K, V>(
  map: ReadonlyMap<K, V>,
  rank: (value: V, key: K, map: ReadonlyMap<K, V>) => number | string | bigint | Date
): Map<K, V>
export function sortBy<T>(
  set: ReadonlySet<T>,
  rank: (value: T, key: T, set: ReadonlySet<T>) => number | string | bigint | Date
): Set<T>
export function sortBy<T extends object>(
  object: T & { [Symbol.iterator]?: never },
  rank: (value: T[keyof T & string], key: keyof T & string, object: T) => number | string | bigint | Date
): T
export function sortBy(collection: object, ...rest: unknown[]): unknown {
  return callForm('sortBy', FORMS, collection, rest)
}
sortBy.iterable = sortIterableBy
sortBy.asyncIterable = sortAsyncIterableBy
