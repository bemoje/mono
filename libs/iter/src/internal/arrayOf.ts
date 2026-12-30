import { groupOf } from './groupOf'

/**
 * What a mapper of several values gives, in an array: an array as it is, a hole kept, so it is skipped as
 * `Array.prototype.flatMap` does.
 */
export function arrayOf<T>(given: Iterable<T>): readonly T[] {
  const group = groupOf(given)
  return Array.isArray(group) ? (group as readonly T[]) : Array.from(group)
}
