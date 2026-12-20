import { someInIterable } from './someInIterable'

/**
 * Whether the predicate holds for any value; `false` for none at all.
 */
export function someInSet<T>(
  set: ReadonlySet<T>,
  predicate: (value: T, key: T, set: ReadonlySet<T>) => boolean
): boolean {
  return someInIterable(set, (value) => {
    return predicate(value, value, set)
  })
}
