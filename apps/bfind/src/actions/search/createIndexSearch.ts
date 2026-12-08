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
 * Searches the index: the paths of the files that have every term of `path` (every file, without one), narrowed by the options of the search,
 * but not by the contents of the files (`file`). The parts of the index that it loads stay loaded for the next search.
 */
export function createIndexSearch(config: Config): (o: SearchOptions) => string[] {
  const TRIE = new TrieMap<number[]>()
  const FILEPATHS = loadIndexPaths()
  const DIRS = loadDirs()
  return (o) => {
    const keys = o.path ?? []
    // Files only: a search of directories is for a command of its own
    const isFile = (index: number) => !DIRS.has(index)
    let results: string[]
    if (keys.length) {
      const normalized = normalizeSearchKeys(config, keys)
      const indices = lookupIndices(normalized, loadIndexTrie(normalized, TRIE))
      results = lookupFilepaths(config, keys, indices, FILEPATHS, isFile)
    } else {
      results = FILEPATHS.filter((_, index) => isFile(index))
    }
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
