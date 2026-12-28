/**
 * An array of values and of such arrays, to any depth.
 * @example
 * const nested: NestedArray<number> = [1, [2, [3]]]
 */
export type NestedArray<V> = Array<V | NestedArray<V>>
