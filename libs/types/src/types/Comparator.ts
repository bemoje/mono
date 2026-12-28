/**
 * Compares two values for `Array.prototype.sort`: below 0 puts `a` first, above 0 `b`.
 */
export type Comparator<T> = (a: T, b: T) => number
