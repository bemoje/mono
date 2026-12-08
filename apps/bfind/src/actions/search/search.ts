import type { SearchOptions } from './SearchOptions'
import { configFile } from '../../config'
import { createIndexSearch } from './createIndexSearch'
import { filterByFileContents } from './filter/filterByFileContents'
import { interactiveSearch } from './interactiveSearch'
import { printResults } from './printResults/printResults'
import { withoutEmptyLists } from './withoutEmptyLists'

/**
 * `parseInput` parses what is typed in the interactive search as the command line of `bfind search`, so that its
 * options can be typed there too.
 */
export async function search(
  keys: string[],
  o: SearchOptions,
  parseInput: (words: string[]) => { keys: string[]; o: SearchOptions }
): Promise<void> {
  const config = configFile.load()
  o = withoutEmptyLists(o)

  // print options
  if (!o.pipe && Object.keys(o).length) {
    console.log(o)
  }

  // search index
  const searchIndex = createIndexSearch(config)
  if (!keys.length) {
    return await interactiveSearch(searchIndex, (words) => {
      const input = parseInput(words)
      // What is typed adds to the options of the command line
      return { keys: input.keys, o: { ...o, ...withoutEmptyLists(input.o) } }
    })
  }
  let results = searchIndex(keys, o)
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
