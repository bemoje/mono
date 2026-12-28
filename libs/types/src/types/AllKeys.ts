import type { ObjectKey } from './ObjectKey'

/**
 * An array of the keys that any object of an array has, as `Object.keys` gives them: a number key as its string, no symbol
 * key. `string[]` where no key is known, as for `[]`.
 * @example
 * AllKeys<[{ a: 1; b: 2 }, { a: 1; c: 3 }]> // ('a' | 'b' | 'c')[]
 */
export type AllKeys<T extends readonly object[]> = [ObjectKey<T[number]>] extends [never]
  ? string[]
  : ObjectKey<T[number]>[]
