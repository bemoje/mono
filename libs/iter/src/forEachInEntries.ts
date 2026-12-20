import { forEachInIterable } from './forEachInIterable'

/**
 * Runs the callback for each pair.
 */
export function forEachInEntries<K, V>(
  entries: Iterable<readonly [K, V]>,
  callback: (value: V, key: K, entries: Iterable<readonly [K, V]>) => void
): void {
  forEachInIterable(entries, ([key, value]) => {
    callback(value, key, entries)
  })
}
