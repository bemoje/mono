/**
 * New pairs in a new array.
 */
export function pairsOf<K, V>(entries: Iterable<readonly [K, V]>): [K, V][] {
  return Array.from(entries, ([key, value]) => {
    return [key, value]
  })
}
