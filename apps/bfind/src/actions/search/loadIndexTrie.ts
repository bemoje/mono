import { TrieMap } from '../../util/TrieMap'
import { WORD_TRIE_DIRNAME } from '../../constants'
import fs from 'fs-extra'
import upath from 'upath'

/**
 * Loads into the trie the parts of the index in `indexDirpath` that the keys start in, those it does not have yet.
 */
export function loadIndexTrie(
  indexDirpath: string,
  normalized: Set<string>,
  TRIE = new TrieMap<number[]>()
): TrieMap<number[]> {
  for (const char of new Set([...normalized].map((key) => key.charAt(0)))) {
    const fpath = upath.join(indexDirpath, WORD_TRIE_DIRNAME, `${char}.json`)
    if (char in TRIE.root || !fs.existsSync(fpath)) {
      continue
    }
    TRIE.root[char] = fs.readJsonSync(fpath)
  }
  return TRIE
}
