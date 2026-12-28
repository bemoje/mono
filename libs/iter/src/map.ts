import type { AnyOnly } from './internal/AnyOnly'
import type { Callback } from './internal/Callback'
import type { ObjectKey } from '@bemoje/types/ObjectKey'
import type { ObjectValue } from '@bemoje/types/ObjectValue'
import type { Pair } from './internal/Pair'
import type { PlainObject } from './internal/PlainObject'
import type { WithValues } from './internal/WithValues'
import { KINDS } from './internal/KINDS'
import { kindOf } from './internal/kindOf'
import { mapAsyncIterable } from './core/mapAsyncIterable'
import { mapIterable } from './core/mapIterable'
import { onPair } from './internal/onPair'

/**
 * A new collection of the same kind, each value what the mapper gives. For an array, a Map, a Set or a plain object, whose symbol keys are left out. `map.iterable` and `map.asyncIterable` take those, lazily, one value at a time.
 */
export function map<T>(collection: AnyOnly<T>, mapper: Callback): T
export function map<T, R>(array: readonly T[], mapper: (value: T, index: number, array: readonly T[]) => R): R[]
export function map<K, V, R>(
  map: ReadonlyMap<K, V>,
  mapper: (value: V, key: K, map: ReadonlyMap<K, V>) => R
): Map<K, R>
export function map<T, R>(set: ReadonlySet<T>, mapper: (value: T, key: T, set: ReadonlySet<T>) => R): Set<R>
export function map<T extends object, R>(
  object: PlainObject<T>,
  mapper: (value: ObjectValue<T>, key: ObjectKey<T>, object: T) => R
): WithValues<T, R>
export function map(collection: object, mapper: Callback): unknown {
  const kind = kindOf('map', map, collection)
  if (kind === KINDS.array) {
    return (collection as unknown[]).map(mapper)
  }
  const mapValue = onPair(mapper, collection)
  const pairs = mapIterable(kind.pairs(collection), (pair): Pair => {
    return [pair[0], mapValue(pair)]
  })
  return kind.of(pairs)
}
map.iterable = mapIterable
map.asyncIterable = mapAsyncIterable
