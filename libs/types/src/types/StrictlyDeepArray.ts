/**
 * Recursively defined array that can contain only arrays (excl. objects) with values of a given type V.
 */
export type StrictlyDeepArray<V> = Array<V | StrictlyDeepArray<V>>
