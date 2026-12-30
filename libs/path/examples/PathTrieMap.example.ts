import { PathTrieMap } from '../src/PathTrieMap'

const trie = new PathTrieMap<number>()

trie.set('src/index.ts', 1)
trie.get('src\\index.ts') // 1
trie.find('src') // [['src/index.ts', 1]]

for (const [path, value] of trie) {
  console.log(path, value) // src/index.ts 1
}

// A trie of the same entries
PathTrieMap.from(JSON.parse(JSON.stringify(trie)))
