/**
 * A pair that `Object.entries` gives: a number key as its string, no symbol key, each key with the value it has, so that
 * the key narrows the value. Of a union, the pairs of each member.
 */
export type ObjectEntry<T> = T extends unknown
  ? { [K in Keys<T>]-?: [key: `${K}`, value: T[K & keyof T]] }[Keys<T>]
  : never

/** A record of any string key has number keys too: they are strings already. */
type Keys<T> = string extends keyof T ? string : Exclude<keyof T, symbol>
