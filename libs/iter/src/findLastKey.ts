import type { Callback } from './internal/Callback'
import { KINDS } from './internal/KINDS'
import { findInIterable } from './core/findInIterable'
import { kindOf } from './internal/kindOf'
import { onPair } from './internal/onPair'
import { reverseIterable } from './core/reverseIterable'

/**
 * The last key whose value the predicate holds for, or `undefined`. For a Map or a plain object.
 */
export function findLastKey<K, V>(
  map: ReadonlyMap<K, V>,
  predicate: (value: V, key: K, map: ReadonlyMap<K, V>) => boolean
): K | undefined
export function findLastKey<T extends object>(
  object: T & { [Symbol.iterator]?: never },
  predicate: (value: T[keyof T & string], key: keyof T & string, object: T) => boolean
): (keyof T & string) | undefined
export function findLastKey(collection: object, predicate: Callback): unknown {
  const kind = kindOf('findLastKey', findLastKey, collection, [KINDS.map, KINDS.object])
  return findInIterable(reverseIterable(kind.pairs(collection)), onPair(predicate, collection))?.[0]
}
