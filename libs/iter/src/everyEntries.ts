import { everyIterable } from './everyIterable'

/**
 * Whether the predicate holds for every value; `true` for none at all.
 */
export function everyEntries<K, V>(
  entries: Iterable<readonly [K, V]>,
  predicate: (value: V, key: K, entries: Iterable<readonly [K, V]>) => boolean
): boolean {
  return everyIterable(entries, ([key, value]) => {
    return predicate(value, key, entries)
  })
}
