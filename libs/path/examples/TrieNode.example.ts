import { PathTrieMap } from '@bemoje/path/PathTrieMap'
import type { TrieNode } from '../src/types/TrieNode'

const trie = PathTrieMap.from([
  ['/usr', 1],
  ['src', 2],
])
const json: { root: TrieNode<number> } = JSON.parse(JSON.stringify(trie))

// { '': { usr: { '\0': 1 } }, src: { '\0': 2 } }
console.log(json.root)
