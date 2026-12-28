import type { AnyOnly } from './internal/AnyOnly'
import type { Callback } from './internal/Callback'
import type { ObjectKey } from '@bemoje/types/ObjectKey'
import type { ObjectValue } from '@bemoje/types/ObjectValue'
import type { PlainObject } from './internal/PlainObject'
import type { Subset } from './internal/Subset'
import { KINDS } from './internal/KINDS'
import { kindOf } from './internal/kindOf'
import { mapArrayAsync } from './core/mapArrayAsync'
import { onPairKey } from './internal/onPairKey'

/**
 * A new collection with the keys the awaited mapper gives, the values kept: of equal keys the last one wins. For a Map or a plain object, whose symbol keys are left out.
 */
export function mapKeysAsync<T>(
  collection: AnyOnly<T>,
  mapper: Callback,
  options?: { concurrency?: number }
): Promise<T>
export function mapKeysAsync<K, V, K2>(
  map: ReadonlyMap<K, V>,
  mapper: (key: K, value: V, map: ReadonlyMap<K, V>) => K2,
  options?: { concurrency?: number }
): Promise<Map<Awaited<K2>, V>>
export function mapKeysAsync<T extends object, K2 extends PropertyKey | PromiseLike<PropertyKey>>(
  object: PlainObject<T>,
  mapper: (key: ObjectKey<T>, value: ObjectValue<T>, object: T) => K2,
  options?: { concurrency?: number }
): Promise<Subset<{ [K in Awaited<K2>]: ObjectValue<T> }>>
export async function mapKeysAsync(
  collection: object,
  mapper: Callback,
  options?: { concurrency?: number }
): Promise<unknown> {
  const kind = kindOf('mapKeysAsync', mapKeysAsync, collection, [KINDS.map, KINDS.object])
  const pairs = Array.from(kind.pairs(collection))
  const keys = await mapArrayAsync(pairs, onPairKey(mapper, collection), options)
  return kind.of(
    pairs.map(([, value], index) => {
      return [keys[index], value]
    })
  )
}
