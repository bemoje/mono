import { someIterable } from './someIterable'

/**
 * Whether the predicate holds for any value; `false` for none at all.
 */
export function someEntries<K, V>(
  entries: Iterable<readonly [K, V]>,
  predicate: (value: V, key: K, entries: Iterable<readonly [K, V]>) => boolean
): boolean {
  return someIterable(entries, ([key, value]) => {
    return predicate(value, key, entries)
  })
}
