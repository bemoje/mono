import { assertIterable } from './internal/assertIterable'

/**
 * How often each value occurs in an iterable, the values in the order they are first seen. Values are the same as they
 * are for a Map: objects by reference, `NaN` equal to `NaN`. A string is read by code points.
 */
export function countValues<T>(values: Iterable<T>): Map<T, number> {
  assertIterable('countValues', values)
  const counts = new Map<T, number>()
  for (const value of values) {
    counts.set(value, (counts.get(value) ?? 0) + 1)
  }
  return counts
}
