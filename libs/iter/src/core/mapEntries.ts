import { mapIterable } from './mapIterable'

/**
 * Maps the value of each pair and keeps its key.
 */
export function mapEntries<K, V, R>(
  entries: Iterable<readonly [K, V]>,
  mapper: (value: V, key: K, entries: Iterable<readonly [K, V]>) => R
): [K, R][] {
  const pairs = mapIterable(entries, ([key, value]): [K, R] => {
    return [key, mapper(value, key, entries)]
  })
  return Array.from(pairs)
}
