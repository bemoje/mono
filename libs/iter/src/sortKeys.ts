import type { Callback } from './internal/Callback'
import { KINDS } from './internal/KINDS'
import { kindOf } from './internal/kindOf'
import { sortPairs } from './internal/sortPairs'

/**
 * A new collection in the order of its keys. For a Map or a plain object.
 */
export function sortKeys<K, V>(map: ReadonlyMap<K, V>, compare?: (a: K, b: K) => number): Map<K, V>
export function sortKeys<T extends object>(
  object: T & { [Symbol.iterator]?: never },
  compare?: (a: keyof T & string, b: keyof T & string) => number
): T
export function sortKeys(collection: object, compare?: Callback): unknown {
  const kind = kindOf('sortKeys', sortKeys, collection, [KINDS.map, KINDS.object])
  return kind.of(sortPairs(kind.pairs(collection), 0, compare))
}
