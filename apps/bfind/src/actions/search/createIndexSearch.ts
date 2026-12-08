import type { Config } from '../../config'
import type { SearchOptions } from './SearchOptions'
import { TrieMap } from '../../util/TrieMap'
import { filterByDirectory } from './filter/filterByDirectory'
import { filterByExtension } from './filter/filterByExtension'
import { loadIndexPaths } from './loadIndexPaths'
import { loadIndexTrie } from './loadIndexTrie'
import { lookupFilepaths } from './lookupFilepaths'
import { lookupIndices } from './lookupIndices'
import { normalizeSearchKeys } from './normalizeSearchKeys'

/**
 * Searches the index: the paths that have every key, narrowed by the options of the search, but not by the contents
 * of the files (`fileSearchTerms`). The parts of the index that it loads stay loaded for the next search.
 */
export function createIndexSearch(config: Config): (keys: string[], o: SearchOptions) => string[] {
  const TRIE = new TrieMap<number[]>()
  const FILEPATHS = loadIndexPaths()
  return (keys, o) => {
    const normalized = normalizeSearchKeys(config, keys)
    const indices = lookupIndices(normalized, loadIndexTrie(normalized, TRIE))
    let results = lookupFilepaths(config, keys, indices, FILEPATHS)
    if (o.extensions) {
      results = filterByExtension(results, o)
    }
    if (o.dir || o.cwd) {
      results = filterByDirectory(results, o)
    }
    return results
  }
}
