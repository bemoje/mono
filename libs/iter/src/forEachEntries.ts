import { forEachIterable } from './forEachIterable'

/**
 * Runs the callback for each pair.
 */
export function forEachEntries<K, V>(
  entries: Iterable<readonly [K, V]>,
  callback: (value: V, key: K, entries: Iterable<readonly [K, V]>) => void
): void {
  forEachIterable(entries, ([key, value]) => {
    callback(value, key, entries)
  })
}
