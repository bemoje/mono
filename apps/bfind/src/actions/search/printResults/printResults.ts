import type { Config } from '../../../config'
import { appendLastModified } from './appendLastModified'
import { colorMatchingParts } from './colorMatchingParts'
import { printIndexAge } from './printIndexAge'
import { printIndexConfigChanged } from './printIndexConfigChanged'
import { printTrimAmount } from './printTrimAmount'
import { sortByLastModified } from './sortByLastModified'

export async function printResults(config: Config, filepaths: string[], keywords: string[]): Promise<void> {
  const statsPaths = await sortByLastModified(config, filepaths)
  for (const [stat, fpath] of statsPaths) {
    console.log(appendLastModified(stat, colorMatchingParts(fpath, keywords)))
  }
  printTrimAmount(config, filepaths)
  printIndexAge()
  printIndexConfigChanged(config)
}
