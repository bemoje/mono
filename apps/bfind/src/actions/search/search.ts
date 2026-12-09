import type { SearchOptions } from './SearchOptions'
import { configFile } from '../../config'
import { interactiveSearch } from './prompt/interactiveSearch'
import { openLiveIndex } from './paths/openLiveIndex'

/**
 * Opens the prompt of the search, with `input` typed in it. `parseInput` reads what is typed as the options of the
 * search, and `optionsHelp` lists them. The index is built in the background when there is none or it is outdated.
 */
export async function search(
  input: string,
  parseInput: (words: string[]) => SearchOptions,
  optionsHelp: (width: number) => string
): Promise<void> {
  const config = configFile.load()
  const openIndex = (onChange: () => void) => openLiveIndex(config, onChange)
  await interactiveSearch(openIndex, parseInput, input, config.maxResults, optionsHelp)
}
