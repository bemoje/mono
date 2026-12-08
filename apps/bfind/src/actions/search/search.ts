import type { SearchOptions } from './SearchOptions'
import { configFile } from '../../config'
import { createIndexSearch } from './createIndexSearch'
import { interactiveSearch } from './interactiveSearch'
import { printIndexAge } from './printIndexAge'
import { printIndexConfigChanged } from './printIndexConfigChanged'

/**
 * Opens the prompt of the search, with `input` typed in it. `parseInput` reads what is typed as the options of the
 * search.
 */
export async function search(input: string, parseInput: (words: string[]) => SearchOptions): Promise<void> {
  const config = configFile.load()
  const searchIndex = createIndexSearch(config)
  printIndexAge()
  printIndexConfigChanged(config)
  await interactiveSearch(searchIndex, parseInput, input, config.maxResults)
}
