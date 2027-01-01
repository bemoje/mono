import { Presets } from '@bemoje/cli-config/Presets'
import { assertNoRegexMadePath } from './actions/search/assertNoRegexMadePath'
import { configFile } from './config'
import { createSearchCommand } from './actions/search/createSearchCommand'
import { hintForRemoved } from './actions/search/removedOptions'

/** The presets of a search: those of the config, which hold the options that a search takes. */
export const presets = new Presets(configFile, {
  options: createSearchCommand().options,
  command: 'bfind presets',
  hintFor: hintForRemoved,
  assertSavable: assertNoRegexMadePath,
})
