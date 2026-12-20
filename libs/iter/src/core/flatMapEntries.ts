import { flatMapIterable } from './flatMapIterable'
import { pairsOf } from '../internal/pairsOf'

/**
 * Maps each pair to several pairs and gives them one after another.
 */
export function flatMapEntries<K, V, K2, V2>(
  entries: Iterable<readonly [K, V]>,
  mapper: (value: V, key: K, entries: Iterable<readonly [K, V]>) => Iterable<readonly [K2, V2]>
): [K2, V2][] {
  return pairsOf(
    flatMapIterable(entries, ([key, value]) => {
      return mapper(value, key, entries)
    })
  )
}
