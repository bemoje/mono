/**
 * A value that `Object.values` gives: that of a number key too, not that of a symbol key. Of a union, the values of each
 * member.
 */
export type ObjectValue<T> = T extends unknown ? ValueAt<T, Exclude<keyof T, symbol>> : never

// Told apart, as a record of symbol keys indexed by never still gives a value
type ValueAt<T, K extends keyof T> = [K] extends [never] ? never : T[K]
