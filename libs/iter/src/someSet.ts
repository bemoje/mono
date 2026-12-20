import { someIterable } from './someIterable'

/**
 * Whether the predicate holds for any value; `false` for none at all.
 */
export function someSet<T>(
  set: ReadonlySet<T>,
  predicate: (value: T, key: T, set: ReadonlySet<T>) => boolean
): boolean {
  return someIterable(set, (value) => {
    return predicate(value, value, set)
  })
}
