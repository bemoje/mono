import type { AnyOnly } from './internal/AnyOnly'
import type { Callback } from './internal/Callback'
import type { ObjectKey } from '@bemoje/types/ObjectKey'
import type { PlainObject } from './internal/PlainObject'
import type { Sortable } from './types/Sortable'
import type { WithoutSymbolKeys } from './internal/WithoutSymbolKeys'
import { KINDS } from './internal/KINDS'
import { kindOf } from './internal/kindOf'
import { sortPairs } from './internal/sortPairs'

/**
 * A new collection in the order of its keys, by the comparator, or by their strings with none: a Map whose keys are numbers, bigints, Dates or objects needs a comparator. The whole-number keys of an object stay first, ascending: the language puts them there. For a Map or a plain object, whose symbol keys are left out.
 */
export function sortKeys<T>(collection: AnyOnly<T>, compare?: (a: NoInfer<T>, b: NoInfer<T>) => number): T
export function sortKeys<K, V>(map: ReadonlyMap<K, V>, compare: (a: K, b: K) => number): Map<K, V>
export function sortKeys<K, V>(
  map: ReadonlyMap<K, V> & ReadonlyMap<Sortable, unknown>,
  compare?: (a: K, b: K) => number
): Map<K, V>
export function sortKeys<T extends object>(
  object: PlainObject<T>,
  compare?: (a: ObjectKey<T>, b: ObjectKey<T>) => number
): WithoutSymbolKeys<T>
export function sortKeys(collection: object, compare?: Callback): unknown {
  const kind = kindOf('sortKeys', sortKeys, collection, [KINDS.map, KINDS.object])
  return kind.of(sortPairs(kind.pairs(collection), 0, compare))
}
