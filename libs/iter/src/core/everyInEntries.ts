import { everyInIterable } from './everyInIterable'

/**
 * Whether the predicate holds for every value; `true` for none at all.
 */
export function everyInEntries<K, V>(
  entries: Iterable<readonly [K, V]>,
  predicate: (value: V, key: K, entries: Iterable<readonly [K, V]>) => boolean
): boolean {
  return everyInIterable(entries, ([key, value]) => {
    return predicate(value, key, entries)
  })
}
