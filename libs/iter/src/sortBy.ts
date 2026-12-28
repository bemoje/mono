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
 * A new collection in the order of what the keys give for each value, a later one for what the earlier ones rank the same: a selector or the name of a property, compared as `SortOrder` says. The whole-number keys of an object stay first, ascending: the language puts them there. For an array, a Map, a Set or a plain object, whose symbol keys are left out. `sortBy.iterable` and `sortBy.asyncIterable` take those, the last one awaiting the selectors.
 * @example
 * sortBy(users, 'name', { by: (user) => user.age, numeric: true, descending: true })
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
