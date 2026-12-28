/**
 * A value that `Object.values` gives: that of a number key too, not that of a symbol key. Of a union, the values of each
 * member.
 */
export type ObjectValue<T> = T extends unknown ? T[Exclude<keyof T, symbol>] : never
