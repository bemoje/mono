import { someInIterable } from './someInIterable'

/**
 * Whether the predicate holds for any value; `false` for none at all.
 */
export function someInEntries<K, V>(
  entries: Iterable<readonly [K, V]>,
  predicate: (value: V, key: K, entries: Iterable<readonly [K, V]>) => boolean
): boolean {
  return someInIterable(entries, ([key, value]) => {
    return predicate(value, key, entries)
  })
}
