import { KINDS } from './internal/KINDS'
import { concatAsyncIterables } from './core/concatAsyncIterables'
import { concatIterables } from './core/concatIterables'
import { kindOf } from './internal/kindOf'

/**
 * One new collection of several of one kind. A later key is over an earlier one. Collections of different element types give the union. For an array, a Map, a Set or a plain object. `concat.iterables` and `concat.asyncIterables` take those.
 */
export function concat<T>(first: readonly T[], ...rest: (readonly T[])[]): T[]
export function concat<F, R extends unknown[]>(
  first: readonly F[],
  ...rest: { [I in keyof R]: readonly R[I][] }
): (F | R[number])[]
export function concat<K, V>(first: ReadonlyMap<K, V>, ...rest: ReadonlyMap<K, V>[]): Map<K, V>
export function concat<F extends ReadonlyMap<unknown, unknown>, R extends ReadonlyMap<unknown, unknown>[]>(
  first: F,
  ...rest: R
): F | R[number] extends ReadonlyMap<infer K, infer V> ? Map<K, V> : never
export function concat<T>(first: ReadonlySet<T>, ...rest: ReadonlySet<T>[]): Set<T>
export function concat<F, R extends unknown[]>(
  first: ReadonlySet<F>,
  ...rest: { [I in keyof R]: ReadonlySet<R[I]> }
): Set<F | R[number]>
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
export function concat(first: object, ...rest: object[]): unknown {
  const kind = kindOf('concat', concat, first)
  if (kind === KINDS.array) {
    // concat, not flat, keeps a hole
    return ([] as unknown[]).concat(first, ...rest)
  }
  const pairs = [first, ...rest].map((collection) => {
    return kind.pairs(collection)
  })
  return kind.of(concatIterables(...pairs))
}
concat.iterables = concatIterables
concat.asyncIterables = concatAsyncIterables
