import { everyIterable } from './everyIterable'

/**
 * Whether the predicate holds for every value; `true` for none at all.
 */
export function everySet<T>(
  set: ReadonlySet<T>,
  predicate: (value: T, key: T, set: ReadonlySet<T>) => boolean
): boolean {
  return everyIterable(set, (value) => {
    return predicate(value, value, set)
  })
}
