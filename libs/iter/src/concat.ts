import type { AnyOnly } from './internal/AnyOnly'
import type { PlainObject } from './internal/PlainObject'
import { KINDS } from './internal/KINDS'
import { concatAsyncIterables } from './core/concatAsyncIterables'
import { concatIterables } from './core/concatIterables'
import { kindOf } from './internal/kindOf'

/**
 * One new collection of several of one kind. A later key is over an earlier one. Collections of different element types give the union. For an array, a Map, a Set or a plain object, whose symbol keys are left out. It has forms for several iterables and for several async iterables.
 */
export function concat<T>(first: AnyOnly<T>, ...rest: NoInfer<T>[]): T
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
export function concat<A extends object, R extends object[]>(
  first: PlainObject<A>,
  ...rest: { [I in keyof R]: PlainObject<R[I]> }
): Merged<Copies<[A, ...R]>>
export function concat(first: object, ...rest: object[]): unknown {
  const kind = kindOf('concat', concat, first)
  for (const collection of rest) {
    kindOf('concat', concat, collection, [kind])
  }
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

// Each object of a tuple as a copy of it: with no symbol key, and a record of
// any string with its number keys
type Copies<Objects extends unknown[]> = { [I in keyof Objects]: Over<Objects[I], Record<never, never>> }

// The objects of a tuple in one, a later one over an earlier one. They are
// joined two by two, then what that gives, and so on: joined one after another,
// 60 objects are nested deeper than TypeScript goes.
type Merged<Objects extends unknown[]> = Objects extends [infer All] ? All : Merged<JoinedByTwo<Objects>>

type JoinedByTwo<Objects extends unknown[], Joined extends unknown[] = []> = Objects extends [
  infer First,
  infer Second,
  ...infer Rest,
]
  ? JoinedByTwo<Rest, [...Joined, Over<Second, First>]>
  : [...Joined, ...ClosedEnd<Objects>]

// Any number of a list may be there: they count as one object that may lack
// each key
type ClosedEnd<Objects extends unknown[]> = Objects extends [] | [unknown]
  ? Objects
  : Objects extends [infer First, ...infer List]
    ? [First, Partial<List[number]>]
    : [Partial<Objects[number]>]

// As `{ ...Below, ...Top }`, with no symbol key, for each member of a union
type Over<Top, Below> = 0 extends 1 & Top
  ? Top
  : Below extends unknown
    ? Top extends unknown
      ? Flat<Uncovered<Below, Top, RequiredKey<Top>> & Covering<Top, Below, keyof Below, RequiredKey<Top>>>
      : never
    : never

// What is seen of an object below another: a key that the other always has is
// gone, one it may lack has both types. The keys are handed over, here and in
// the next type: found anew for each key, they take quadratic time on a large
// object.
type Uncovered<Below, Top, TopAlways> = {
  [K in keyof Below as K extends TopAlways ? never : Exclude<K, symbol>]: K extends keyof Top
    ? Below[K] | Exclude<Top[K], undefined>
    : Below[K]
}

// What an object puts over the one below: all of it, but an optional key that
// the one below names too, which is seen there. Over a record, which has any
// key and names none, an optional key has both types.
type Covering<Top, Below, BelowKey, TopAlways> = {
  [
    K in keyof Top as K extends TopAlways
      ? Exclude<K, symbol>
      : IsNamedIn<K, BelowKey> extends true
        ? never
        : Exclude<K, symbol>
  ]: K extends TopAlways ? Top[K] : K extends keyof Below ? Top[K] | Below[K] : Top[K]
}

// Whether the key itself is one of the keys: 'a' is of `'a' | 'b'`, and not of
// `string`
type IsNamedIn<K, Keys> = K extends Keys ? ([Extract<Keys, K>] extends [never] ? false : true) : false

type RequiredKey<T> = keyof { [K in keyof T as Record<never, never> extends Pick<T, K> ? never : K]: T[K] }

type Flat<T> = { -readonly [K in keyof T]: T[K] }
