import type { TrieMap } from '../../util/TrieMap'

export function lookupIndices(keywords: Set<string>, TRIE: TrieMap<number[]>): Set<number>[] {
  const sets: Set<number>[] = []
  for (const kw of keywords) {
    const set = new Set<number>()
    for (const indices of TRIE.values(kw)) {
      for (const i of indices) {
        set.add(i)
      }
    }
    sets.push(set)
  }
  return sets
}
