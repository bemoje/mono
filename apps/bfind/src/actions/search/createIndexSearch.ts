import type { Config } from '../../config'
import { DIR_LIST_FILEPATH } from '../../constants'
import type { SearchOptions } from './SearchOptions'
import { TrieMap } from '../../util/TrieMap'
import { filterByDirectory } from './filter/filterByDirectory'
import fs from 'fs-extra'
import { loadIndexPaths } from './loadIndexPaths'
import { loadIndexTrie } from './loadIndexTrie'
import { lookupFilepaths } from './lookupFilepaths'
import { lookupIndices } from './lookupIndices'
import { normalizeSearchKeys } from './normalizeSearchKeys'
import upath from 'upath'

/**
 * Searches the index: the paths that have every key, narrowed by the options of the search, but not by the contents
 * of the files (`fileSearchTerms`). The parts of the index that it loads stay loaded for the next search.
 */
export function createIndexSearch(config: Config): (keys: string[], o: SearchOptions) => string[] {
  const TRIE = new TrieMap<number[]>()
  const FILEPATHS = loadIndexPaths()
  let DIRS: Set<number> | undefined
  return (keys, o) => {
    const normalized = normalizeSearchKeys(config, keys)
    const indices = lookupIndices(normalized, loadIndexTrie(normalized, TRIE))
    let include: ((index: number) => boolean) | undefined
    if (o.only === 'f' || o.only === 'd') {
      DIRS ??= loadDirs()
      const dirs = o.only === 'd'
      include = (index) => DIRS!.has(index) === dirs
    }
    let results = lookupFilepaths(config, keys, indices, FILEPATHS, include)
    if (o.cwd || o.relative) {
      results = filterByDirectory(results, process.cwd())
    }
    if (o.relative) {
      results = results.map((fspath) => upath.relative(process.cwd(), fspath) || '.')
    }
    return results
  }
}

/** The indices of the paths of the index that are directories. */
function loadDirs(): Set<number> {
  if (!fs.existsSync(DIR_LIST_FILEPATH)) {
    throw new Error('The index does not say which paths are directories. Run `bfind index` to build it anew.')
  }
  return new Set(fs.readJsonSync(DIR_LIST_FILEPATH) as number[])
}
