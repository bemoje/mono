import type { AnyOnly } from './internal/AnyOnly'
import type { Callback } from './internal/Callback'
import type { ObjectKey } from '@bemoje/types/ObjectKey'
import type { ObjectValue } from '@bemoje/types/ObjectValue'
import type { PlainObject } from './internal/PlainObject'
import type { WithValues } from './internal/WithValues'
import { KINDS } from './internal/KINDS'
import { kindOf } from './internal/kindOf'
import { mapArrayAsync } from './core/mapArrayAsync'
import { mapIterableAsync } from './core/mapIterableAsync'
import { onPair } from './internal/onPair'

/**
 * A new collection of the same kind, each value what the awaited mapper gives. For an array, a Map, a Set or a plain object, whose symbol keys are left out. `mapAsync.iterable` takes that, lazily, one at a time.
 */
export function mapAsync<T>(
  collection: AnyOnly<T>,
  mapper: Callback,
  options?: { concurrency?: number }
): Promise<T>
export function mapAsync<T, R>(
  array: readonly T[],
  mapper: (value: T, index: number, array: readonly T[]) => R,
  options?: { concurrency?: number }
): Promise<Awaited<R>[]>
export function mapAsync<K, V, R>(
  map: ReadonlyMap<K, V>,
  mapper: (value: V, key: K, map: ReadonlyMap<K, V>) => R,
  options?: { concurrency?: number }
): Promise<Map<K, Awaited<R>>>
export function mapAsync<T, R>(
  set: ReadonlySet<T>,
  mapper: (value: T, key: T, set: ReadonlySet<T>) => R,
  options?: { concurrency?: number }
): Promise<Set<Awaited<R>>>
export function mapAsync<T extends object, R>(
  object: PlainObject<T>,
  mapper: (value: ObjectValue<T>, key: ObjectKey<T>, object: T) => R,
  options?: { concurrency?: number }
): Promise<WithValues<T, Awaited<R>>>
export async function mapAsync(
  collection: object,
  mapper: Callback,
  options?: { concurrency?: number }
): Promise<unknown> {
  const kind = kindOf('mapAsync', mapAsync, collection)
  if (kind === KINDS.array) {
    return await mapArrayAsync(collection as unknown[], mapper, options)
  }
  const pairs = Array.from(kind.pairs(collection))
  const values = await mapArrayAsync(pairs, onPair(mapper, collection), options)
  return kind.of(
    pairs.map(([key], index) => {
      return [key, values[index]]
    })
  )
}
mapAsync.iterable = mapIterableAsync
