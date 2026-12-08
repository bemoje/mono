import type { Config } from '../../../config'
import { appendLastModified } from './appendLastModified'
import { colorMatchingParts } from './colorMatchingParts'
import { isWindows } from '@bemoje/os/isWindows'
import { printIndexAge } from './printIndexAge'
import { printIndexConfigChanged } from './printIndexConfigChanged'
import { printTrimAmount } from './printTrimAmount'
import { sortByLastModified } from './sortByLastModified'

export async function printResults(config: Config, filepaths: string[], keywords: string[]): Promise<void> {
  const statsPaths = await sortByLastModified(config, filepaths)
  for (const [stat, fpath] of statsPaths) {
    const out = appendLastModified(stat, colorMatchingParts(fpath, keywords))
    console.log(isWindows() ? out.replaceAll('/', '\\') : out)
  }
  printTrimAmount(config, filepaths)
  printIndexAge()
  printIndexConfigChanged(config)
}
