/**
 * A key that `Object.keys` gives: a number key as its string, no symbol key. Of a union, the keys of each member.
 */
export type ObjectKey<T> = T extends unknown ? `${Exclude<keyof T, symbol>}` : never
