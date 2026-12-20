import { callForm } from './internal/callForm'
import { concatAsyncIterables } from './core/concatAsyncIterables'
import { concatIterables } from './core/concatIterables'
import { concatMaps } from './core/concatMaps'
import { concatObjects } from './core/concatObjects'

const FORMS = {
  array: (...arrays: unknown[][]) => {
    // concat, not flat, keeps a hole
    return ([] as unknown[]).concat(...arrays)
  },
  map: concatMaps,
  set: (...sets: ReadonlySet<unknown>[]) => {
    return new Set(
      sets.flatMap((set) => {
        return [...set]
      })
    )
  },
  object: concatObjects,
}

/**
 * One new collection of several of one kind. A later key is over an earlier one. For an array, a Map, a Set or a plain object. `concat.iterables` and `concat.asyncIterables` take those.
 */
export function concat<T>(first: readonly T[], ...rest: (readonly T[])[]): T[]
export function concat<K, V>(first: ReadonlyMap<K, V>, ...rest: ReadonlyMap<K, V>[]): Map<K, V>
export function concat<T>(first: ReadonlySet<T>, ...rest: ReadonlySet<T>[]): Set<T>
export function concat<A extends object, B extends object>(
  first: A & { [Symbol.iterator]?: never },
  second: B & { [Symbol.iterator]?: never }
): { [K in keyof (A & B)]: (A & B)[K] }
export function concat<A extends object, B extends object, C extends object>(
  first: A & { [Symbol.iterator]?: never },
  second: B & { [Symbol.iterator]?: never },
  third: C & { [Symbol.iterator]?: never }
): { [K in keyof (A & B & C)]: (A & B & C)[K] }
export function concat<T extends object>(
  first: T & { [Symbol.iterator]?: never },
  ...rest: (T & { [Symbol.iterator]?: never })[]
): T
export function concat(first: object, ...rest: unknown[]): unknown {
  return callForm('concat', FORMS, first, rest)
}
concat.iterables = concatIterables
concat.asyncIterables = concatAsyncIterables
