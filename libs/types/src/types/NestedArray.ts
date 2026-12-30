/**
 * An array of values and of such arrays, to any depth.
 */
export type NestedArray<V> = Array<V | NestedArray<V>>
