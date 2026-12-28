import type { Callback } from './internal/Callback'
import type { Pair } from './internal/Pair'
import { KINDS } from './internal/KINDS'
import { kindOf } from './internal/kindOf'
import { mapArrayAsync } from './core/mapArrayAsync'
import { mapIterableAsync } from './core/mapIterableAsync'
import { onPair } from './internal/onPair'

/**
 * A new collection of the same kind, each value what the awaited mapper gives. For an array, a Map, a Set or a plain object. `mapAsync.iterable` takes that.
 */
export function mapAsync<T, R>(
  array: readonly T[],
  mapper: (value: T, index: number, array: readonly T[]) => R | PromiseLike<R>,
  options?: { concurrency?: number }
): Promise<R[]>
export function mapAsync<K, V, R>(
  map: ReadonlyMap<K, V>,
  mapper: (value: V, key: K, map: ReadonlyMap<K, V>) => R | PromiseLike<R>,
  options?: { concurrency?: number }
): Promise<Map<K, R>>
export function mapAsync<T, R>(
  set: ReadonlySet<T>,
  mapper: (value: T, key: T, set: ReadonlySet<T>) => R | PromiseLike<R>,
  options?: { concurrency?: number }
): Promise<Set<R>>
export function mapAsync<T extends object, R>(
  object: T & { [Symbol.iterator]?: never },
  mapper: (value: T[keyof T & string], key: keyof T & string, object: T) => R | PromiseLike<R>,
  options?: { concurrency?: number }
): Promise<{ [K in keyof T & string]: R }>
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
  const mapValue = onPair(mapper, collection)
  if (kind === KINDS.set) {
    // As an array: no mapper starts after one that throws synchronously
    return new Set(await mapArrayAsync(pairs, mapValue, options))
  }
  const mapped = await mapArrayAsync(
    pairs,
    async (pair): Promise<Pair> => {
      return [pair[0], await mapValue(pair)]
    },
    options
  )
  return kind.of(mapped)
}
mapAsync.iterable = mapIterableAsync
