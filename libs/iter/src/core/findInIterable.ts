/**
 * The first value the predicate holds for, or `undefined`. A type guard narrows it.
 */
export function findInIterable<T, S extends T>(
  iterable: Iterable<T>,
  predicate: (value: T, index: number) => value is S
): S | undefined
export function findInIterable<T>(
  iterable: Iterable<T>,
  predicate: (value: T, index: number) => boolean
): T | undefined
export function findInIterable<T>(
  iterable: Iterable<T>,
  predicate: (value: T, index: number) => boolean
): T | undefined {
  let index = 0
  for (const value of iterable) {
    if (predicate(value, index++)) {
      return value
    }
  }
  return undefined
}
