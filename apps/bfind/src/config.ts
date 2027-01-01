import { CONFIG_FILEPATH } from './constants'
import { CONFIG_HISTORY_DIRPATH } from './constants'
import { CONFIG_HISTORY_MAX } from './constants'
import { BfindConfigStore } from './BfindConfigStore'
import { CliConfig } from '@bemoje/cli-config/CliConfig'
import { Type } from '@sinclair/typebox'
import { isWindows } from '@bemoje/os/isWindows'
import { assertNoRegexMadePath } from './actions/search/assertNoRegexMadePath'
import { hintForRemoved } from './actions/search/removedOptions'
import { relativeRootdirsIn } from './relativeRootdirsIn'
import { upgradeConfig } from './upgradeConfig'

/** bfind's own settings of the config. */
export const ownSettings = {
  caseInsensitive: Type.Boolean({
    description: 'Whether or not to ignore case when searching file paths.',
    default: !!isWindows(),
  }),
  contentSearchMaxSizeMB: Type.Integer({
    description: 'The maximum size of files (in megabytes) to search content within.',
    default: 1,
    minimum: 0,
  }),
  reindexAfterMinutes: Type.Integer({
    description:
      'A search builds the index anew in the background when it is older than this many minutes. Zero: at every search.',
    default: 10,
    minimum: 0,
  }),
  maxResults: Type.Integer({
    description: 'The maximum number of search results to display. Set to zero to disable.',
    default: 0,
  }),
}

export const config = new CliConfig({
  filepath: CONFIG_FILEPATH,
  settings: ownSettings,
  history: { dirpath: CONFIG_HISTORY_DIRPATH, max: CONFIG_HISTORY_MAX },
  defaults: true,
  presets: { hintFor: hintForRemoved, assertSavable: assertNoRegexMadePath },
  store: (kept) => {
    return new BfindConfigStore(kept)
  },
  upgrade: upgradeConfig,
  check: relativeRootdirsIn,
})

export type Config = ReturnType<typeof config.file.load>
