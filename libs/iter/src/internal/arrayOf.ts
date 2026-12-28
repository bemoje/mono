import { groupOf } from './groupOf'

/**
 * What a mapper of `flatMap` gives, in an array: an array as it is, a hole kept, so `flatMap` skips it as it does
 * natively.
 */
export function arrayOf<T>(given: Iterable<T>): readonly T[] {
  const group = groupOf(given)
  return Array.isArray(group) ? (group as readonly T[]) : Array.from(group)
}
