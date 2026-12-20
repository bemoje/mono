/**
 * The values in an array: an array as it is, a hole kept, so `flat` and `flatMap` skip it as they do natively.
 */
export function arrayOf<T>(iterable: Iterable<T>): readonly T[] {
  return Array.isArray(iterable) ? (iterable as readonly T[]) : Array.from(iterable)
}
