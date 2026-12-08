import { TrieMap } from '../../util/TrieMap'
import { WORD_TRIE_DIRPATH } from '../../constants'
import fs from 'fs-extra'
import upath from 'upath'

export async function loadIndexTrie(normalized: Set<string>): Promise<TrieMap<number[]>> {
  const TRIE = new TrieMap<number[]>()
  const leadChars = [...normalized].map((key) => key.charAt(0))
  for (const char of leadChars) {
    const fpath = upath.join(WORD_TRIE_DIRPATH, `${char}.json`)
    if (!fs.existsSync(fpath)) {
      continue
    }
    TRIE.root[char] = await fs.readJson(fpath)
  }
  return TRIE
}
