import type { SearchOptions } from './SearchOptions'
import { configFile } from '../../config'
import { createIndexSearch } from './createIndexSearch'
import { filterByFileContents } from './filter/filterByFileContents'
import { interactiveSearch } from './interactiveSearch'
import { printResults } from './printResults/printResults'

export async function search(keys: string[], o: SearchOptions = {}): Promise<void> {
  const config = configFile.load()
  // A list option that is not given comes as an empty list: left out, as any option that is not given
  o = Object.fromEntries(Object.entries(o).filter(([, value]) => !Array.isArray(value) || value.length))

  // print options
  if (!o.pipe && Object.keys(o).length) {
    console.log(o)
  }

  // search index
  const searchIndex = createIndexSearch(config, o)
  if (!keys.length) {
    return await interactiveSearch(searchIndex)
  }
  let results = searchIndex(keys)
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
