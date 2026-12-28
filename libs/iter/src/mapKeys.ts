import type { Callback } from './internal/Callback'
import type { Pair } from './internal/Pair'
import { KINDS } from './internal/KINDS'
import { kindOf } from './internal/kindOf'
import { mapIterable } from './core/mapIterable'
import { onPairKey } from './internal/onPairKey'

/**
 * A new collection with the keys the mapper gives, the values kept. For a Map or a plain object.
 */
export function mapKeys<K, V, K2>(
  map: ReadonlyMap<K, V>,
  mapper: (key: K, value: V, map: ReadonlyMap<K, V>) => K2
): Map<K2, V>
export function mapKeys<T extends object, K2 extends PropertyKey>(
  object: T & { [Symbol.iterator]?: never },
  mapper: (key: keyof T & string, value: T[keyof T & string], object: T) => K2
): { [K in K2]: T[keyof T & string] }
export function mapKeys(collection: object, mapper: Callback): unknown {
  const kind = kindOf('mapKeys', mapKeys, collection, [KINDS.map, KINDS.object])
  const mapKey = onPairKey(mapper, collection)
  const pairs = mapIterable(kind.pairs(collection), (pair): Pair => {
    return [mapKey(pair), pair[1]]
  })
  return kind.of(pairs)
}
