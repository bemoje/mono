import { CONFIG_FILEPATH } from './constants'
import { CONFIG_HISTORY_DIRPATH } from './constants'
import { CONFIG_HISTORY_MAX } from './constants'
import { createConfigFile } from '@bemoje/config/createConfigFile'
import { Type } from '@sinclair/typebox'

const ConfigSchema = Type.Object(
  {
    repoGlobs: Type.Array(Type.String(), {
      description:
        'Globs of the repo directories, such as ~/repos/* or C:/Users/me/repos/*: every directory they match is a repo. ~ at the start is the home directory.',
      default: [],
    }),
    ideLaunchCommand: Type.String({
      description:
        'The command that opens a repo, which gets the directory as its last argument. It may have arguments (code -n), and quotes around a path with spaces.',
      default: 'code',
    }),
  },
  { default: {} }
)

export const configFile = createConfigFile(ConfigSchema, CONFIG_FILEPATH, {
  history: { dirpath: CONFIG_HISTORY_DIRPATH, max: CONFIG_HISTORY_MAX },
})
