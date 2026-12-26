import { CONFIG_FILEPATH } from './constants'
import { CONFIG_HISTORY_DIRPATH } from './constants'
import { CONFIG_HISTORY_MAX } from './constants'
import { ConfigFile } from '@bemoje/config/ConfigFile'
import { Type } from '@sinclair/typebox'

const ConfigSchema = Type.Object(
  {
    repoGlobs: Type.Array(Type.String(), {
      description:
        'Globs of the repo folders, such as ~/repos/* or C:/Users/me/repos/*: every folder they match is a repo. ~ at the start is the home folder.',
      default: [],
    }),
    ideLaunchCommand: Type.String({
      description:
        'The command that opens a repo, which gets the folder as its last argument. It may have arguments (code -n), and quotes around a path with spaces.',
      default: 'code',
    }),
  },
  { default: {} }
)

export const configFile = new ConfigFile(ConfigSchema, CONFIG_FILEPATH, {
  history: { dirpath: CONFIG_HISTORY_DIRPATH, max: CONFIG_HISTORY_MAX },
})
