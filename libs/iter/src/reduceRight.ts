import type { Callback } from './internal/Callback'
import { KINDS } from './internal/KINDS'
import { kindOf } from './internal/kindOf'
import { reduceWith } from './internal/reduceWith'
import { reverseIterable } from './core/reverseIterable'

/**
 * Reduces to one value from the last to the first, as `Array.prototype.reduceRight`. For an array, a Map, a Set or a plain object.
 */
export function reduceRight<T>(
  array: readonly T[],
  reducer: (accumulator: T, value: T, index: number, array: readonly T[]) => T
): T
export function reduceRight<T, R>(
  array: readonly T[],
  reducer: (accumulator: R, value: T, index: number, array: readonly T[]) => R,
  initial: R
): R
export function reduceRight<K, V>(
  map: ReadonlyMap<K, V>,
  reducer: (accumulator: V, value: V, key: K, map: ReadonlyMap<K, V>) => V
): V
export function reduceRight<K, V, R>(
  map: ReadonlyMap<K, V>,
  reducer: (accumulator: R, value: V, key: K, map: ReadonlyMap<K, V>) => R,
  initial: R
): R
export function reduceRight<T>(
  set: ReadonlySet<T>,
  reducer: (accumulator: T, value: T, key: T, set: ReadonlySet<T>) => T
): T
export function reduceRight<T, R>(
  set: ReadonlySet<T>,
  reducer: (accumulator: R, value: T, key: T, set: ReadonlySet<T>) => R,
  initial: R
): R
export function reduceRight<T extends object>(
  object: T & { [Symbol.iterator]?: never },
  reducer: (
    accumulator: T[keyof T & string],
    value: T[keyof T & string],
    key: keyof T & string,
    object: T
  ) => T[keyof T & string]
): T[keyof T & string]
export function reduceRight<T extends object, R>(
  object: T & { [Symbol.iterator]?: never },
  reducer: (accumulator: R, value: T[keyof T & string], key: keyof T & string, object: T) => R,
  initial: R
): R
export function reduceRight(collection: object, reducer: Callback, ...initial: [] | [unknown]): unknown {
  const kind = kindOf('reduceRight', reduceRight, collection)
  if (kind === KINDS.array) {
    return Reflect.apply((collection as unknown[]).reduceRight, collection, [reducer, ...initial])
  }
  return reduceWith(
    reverseIterable(kind.pairs(collection)),
    (accumulator, value, key) => {
      return reducer(accumulator, value, key, collection)
    },
    initial
  )
}
