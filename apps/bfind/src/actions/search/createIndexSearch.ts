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
 * Searches the index: the paths of the files that have every term of `path`, narrowed by the options of the search,
 * but not by the contents of the files (`file`). The parts of the index that it loads stay loaded for the next search.
 */
export function createIndexSearch(config: Config): (o: SearchOptions) => string[] {
  const TRIE = new TrieMap<number[]>()
  const FILEPATHS = loadIndexPaths()
  const DIRS = loadDirs()
  return (o) => {
    const keys = o.path ?? []
    const normalized = normalizeSearchKeys(config, keys)
    const indices = lookupIndices(normalized, loadIndexTrie(normalized, TRIE))
    // Files only: a search of directories is for a command of its own
    let results = lookupFilepaths(config, keys, indices, FILEPATHS, (index) => !DIRS.has(index))
    if (o.cwd || o.relative) {
      results = filterByDirectory(results, process.cwd())
    }
    if (o.relative) {
      results = results.map((fspath) => upath.relative(process.cwd(), fspath))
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
