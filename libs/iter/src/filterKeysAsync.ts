import type { AnyOnly } from './internal/AnyOnly'
import type { Callback } from './internal/Callback'
import type { ObjectKey } from '@bemoje/types/ObjectKey'
import type { ObjectValue } from '@bemoje/types/ObjectValue'
import type { PlainObject } from './internal/PlainObject'
import type { Subset } from './internal/Subset'
import { KINDS } from './internal/KINDS'
import { filterArrayAsync } from './core/filterArrayAsync'
import { kindOf } from './internal/kindOf'
import { onPairKey } from './internal/onPairKey'

/**
 * Keeps the entries whose key the awaited predicate holds for. With no concurrency limit all start at once, so a stop called after an `await` stops nothing. For a Map or a plain object, whose symbol keys are left out.
 */
export function filterKeysAsync<T>(
  collection: AnyOnly<T>,
  predicate: Callback,
  options?: { concurrency?: number }
): Promise<T>
export function filterKeysAsync<K, V>(
  map: ReadonlyMap<K, V>,
  predicate: (
    key: K,
    value: V,
    map: ReadonlyMap<K, V>,
    ctx: { stop: () => void }
  ) => boolean | PromiseLike<boolean>,
  options?: { concurrency?: number }
): Promise<Map<K, V>>
export function filterKeysAsync<T extends object>(
  object: PlainObject<T>,
  predicate: (
    key: ObjectKey<T>,
    value: ObjectValue<T>,
    object: T,
    ctx: { stop: () => void }
  ) => boolean | PromiseLike<boolean>,
  options?: { concurrency?: number }
): Promise<Subset<T>>
export async function filterKeysAsync(
  collection: object,
  predicate: Callback,
  options?: { concurrency?: number }
): Promise<unknown> {
  const kind = kindOf('filterKeysAsync', filterKeysAsync, collection, [KINDS.map, KINDS.object])
  const pairs = await filterArrayAsync(
    Array.from(kind.pairs(collection)),
    onPairKey(predicate, collection),
    options
  )
  return kind.of(pairs)
}
