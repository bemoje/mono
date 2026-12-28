import type { Callback } from './internal/Callback'
import type { Pair } from './internal/Pair'
import { KINDS } from './internal/KINDS'
import { kindOf } from './internal/kindOf'
import { mapArrayAsync } from './core/mapArrayAsync'
import { onPairKey } from './internal/onPairKey'

/**
 * A new collection with the keys the awaited mapper gives, the values kept. For a Map or a plain object.
 */
export function mapKeysAsync<K, V, K2>(
  map: ReadonlyMap<K, V>,
  mapper: (key: K, value: V, map: ReadonlyMap<K, V>) => K2 | PromiseLike<K2>,
  options?: { concurrency?: number }
): Promise<Map<K2, V>>
export function mapKeysAsync<T extends object, K2 extends PropertyKey>(
  object: T & { [Symbol.iterator]?: never },
  mapper: (key: keyof T & string, value: T[keyof T & string], object: T) => K2 | PromiseLike<K2>,
  options?: { concurrency?: number }
): Promise<{ [K in K2]: T[keyof T & string] }>
export async function mapKeysAsync(
  collection: object,
  mapper: Callback,
  options?: { concurrency?: number }
): Promise<unknown> {
  const kind = kindOf('mapKeysAsync', mapKeysAsync, collection, [KINDS.map, KINDS.object])
  const mapKey = onPairKey(mapper, collection)
  const pairs = await mapArrayAsync(
    Array.from(kind.pairs(collection)),
    async (pair): Promise<Pair> => {
      return [await mapKey(pair), pair[1]]
    },
    options
  )
  return kind.of(pairs)
}
