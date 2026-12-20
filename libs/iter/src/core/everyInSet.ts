import { everyInIterable } from './everyInIterable'

/**
 * Whether the predicate holds for every value; `true` for none at all.
 */
export function everyInSet<T>(
  set: ReadonlySet<T>,
  predicate: (value: T, key: T, set: ReadonlySet<T>) => boolean
): boolean {
  return everyInIterable(set, (value) => {
    return predicate(value, value, set)
  })
}
