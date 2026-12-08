import type { SearchOptions } from './SearchOptions'
import { configFile } from '../../config'
import { filterByDirectory } from './filter/filterByDirectory'
import { filterByExtension } from './filter/filterByExtension'
import { filterByFileContents } from './filter/filterByFileContents'
import { loadIndexPaths } from './loadIndexPaths'
import { loadIndexTrie } from './loadIndexTrie'
import { lookupFilepaths } from './lookupFilepaths'
import { lookupIndices } from './lookupIndices'
import { normalizeSearchKeys } from './normalizeSearchKeys'
import { printResults } from './printResults/printResults'

export async function search(keys: string[], o: SearchOptions = {}): Promise<void> {
  const config = configFile.load()
  // A list option that is not given comes as an empty list: left out, as any option that is not given
  o = Object.fromEntries(Object.entries(o).filter(([, value]) => !Array.isArray(value) || value.length))

  // print options
  if (!o.pipe && Object.keys(o).length) {
    console.log(o)
  }

  // load data
  const normalized = normalizeSearchKeys(config, keys)
  const TRIE = await loadIndexTrie(normalized)
  const FILEPATHS = await loadIndexPaths()

  // search index
  const indices = lookupIndices(normalized, TRIE)
  let results = lookupFilepaths(config, keys, indices, FILEPATHS)

  // filter result
  if (o.extensions) {
    results = filterByExtension(results, o)
  }
  if (o.dir || o.cwd) {
    results = filterByDirectory(results, o)
  }
  if (o.fileSearchTerms) {
    results = await filterByFileContents(results, o)
  }

  // print result
  if (o.pipe) {
    for (const fspath of results) {
      console.log(fspath)
    }
    return
  }
  await printResults(config, results, keys)
}
