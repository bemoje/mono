import type { AnyOnly } from './internal/AnyOnly'
import type { Callback } from './internal/Callback'
import type { ObjectKey } from '@bemoje/types/ObjectKey'
import type { ObjectValue } from '@bemoje/types/ObjectValue'
import type { Pair } from './internal/Pair'
import type { PlainObject } from './internal/PlainObject'
import type { Subset } from './internal/Subset'
import { KINDS } from './internal/KINDS'
import { kindOf } from './internal/kindOf'
import { mapIterable } from './core/mapIterable'
import { onPairKey } from './internal/onPairKey'

/**
 * A new collection with the keys the mapper gives, the values kept: of equal keys the last one wins. For a Map or a plain object, whose symbol keys are left out.
 */
export function mapKeys<T>(collection: AnyOnly<T>, mapper: Callback): T
export function mapKeys<K, V, K2>(
  map: ReadonlyMap<K, V>,
  mapper: (key: K, value: V, map: ReadonlyMap<K, V>) => K2
): Map<K2, V>
export function mapKeys<T extends object, K2 extends PropertyKey>(
  object: PlainObject<T>,
  mapper: (key: ObjectKey<T>, value: ObjectValue<T>, object: T) => K2
): Subset<{ [K in K2]: ObjectValue<T> }>
export function mapKeys(collection: object, mapper: Callback): unknown {
  const kind = kindOf('mapKeys', mapKeys, collection, [KINDS.map, KINDS.object])
  const mapKey = onPairKey(mapper, collection)
  const pairs = mapIterable(kind.pairs(collection), (pair): Pair => {
    return [mapKey(pair), pair[1]]
  })
  return kind.of(pairs)
}
