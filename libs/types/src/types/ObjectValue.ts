/**
 * A value that `Object.values` gives: that of a number key too, not that of a symbol key. Of a union, the values of each
 * member.
 */
export type ObjectValue<T> = T extends unknown ? ValueAt<T, Exclude<keyof T, symbol>> : never

/** Told apart, as `Record<symbol, V>[never]` is `V`. */
type ValueAt<T, K extends keyof T> = [K] extends [never] ? never : T[K]
