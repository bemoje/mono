import type { AnyOnly } from './internal/AnyOnly'
import type { ObjectKey } from '@bemoje/types/ObjectKey'
import type { ObjectValue } from '@bemoje/types/ObjectValue'
import type { PlainObject } from './internal/PlainObject'
import type { SortKeys } from './types/SortKeys'
import type { WithoutSymbolKeys } from './internal/WithoutSymbolKeys'
import { KINDS } from './internal/KINDS'
import { adaptSortKeys } from './internal/adaptSortKeys'
import { kindOf } from './internal/kindOf'
import { onPair } from './internal/onPair'
import { sortArrayBy } from './core/sortArrayBy'
import { sortAsyncIterableBy } from './core/sortAsyncIterableBy'
import { sortIterableBy } from './core/sortIterableBy'

/**
 * A new collection in the order of what the selectors give for each value: a later one orders the values that the earlier ones rank the same. A key is a selector or the name of a property of the value (`'name'`), alone or as `by` of `{ by, descending, numeric, natural, locale }`. With no method the ranks are compared by their strings, as `toSorted` does; `numeric` compares numbers, bigints and Dates by value, `natural` puts 'file2' before 'file10', `locale` compares strings as a locale does. For an array, a Map, a Set or a plain object. `sortBy.iterable` takes that, and `sortBy.asyncIterable` with one selector and an order.
 */
export function sortBy<T>(
  collection: AnyOnly<T>,
  ...keys: SortKeys<[value: NoInfer<T>, key: NoInfer<T>, collection: NoInfer<T>]>
): T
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
  object: PlainObject<T>,
  ...keys: SortKeys<[value: ObjectValue<T>, key: ObjectKey<T>, object: T]>
): WithoutSymbolKeys<T>
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- the overloads hold the types
export function sortBy(collection: object, ...keys: SortKeys<any[]>): unknown {
  const kind = kindOf('sortBy', sortBy, collection)
  if (kind === KINDS.array) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- as above
    return sortArrayBy(collection as any[], ...keys)
  }
  const keysOfPairs = adaptSortKeys(keys, (by) => {
    return onPair(by, collection)
  })
  return kind.of(sortArrayBy(Array.from(kind.pairs(collection)), ...keysOfPairs))
}
sortBy.iterable = sortIterableBy
sortBy.asyncIterable = sortAsyncIterableBy
