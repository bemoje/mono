import { mapIterable } from './mapIterable'

/**
 * Maps the key of each pair and keeps its value.
 */
export function mapEntriesKeys<K, V, K2>(
  entries: Iterable<readonly [K, V]>,
  mapper: (key: K, value: V, entries: Iterable<readonly [K, V]>) => K2
): [K2, V][] {
  const pairs = mapIterable(entries, ([key, value]): [K2, V] => {
    return [mapper(key, value, entries), value]
  })
  return Array.from(pairs)
}
