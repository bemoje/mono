import type { CliWithConfig } from '../../types/CliWithConfig'
import type { CommandWithDefaults } from '../defaults/CommandWithDefaults'
import type { ConfigFile } from '@bemoje/config/ConfigFile'
import type { ConfigState } from './ConfigState'
import type { ConfigStore } from '@bemoje/config/ConfigStore'
import { configFileOf } from './configFileOf'

/**
 * Reads the config file of the CLI and writes nothing, neither the file, its schema nor a copy. It refuses a content
 * with a mistake, and holds no list that the file does not.
 */
export function makeConfigReader(
  cli: CliWithConfig,
  state: ConfigState,
  commands: ReadonlyMap<string, CommandWithDefaults> | undefined
): ConfigFile<object> {
  return configFileOf(cli, state, commands, { storedBy: readOnlyStoreOf })
}

// the schema store parses, and only it writes the schema when it reads
function readOnlyStoreOf(jsonStore: ConfigStore<object>, schemaStore: ConfigStore<object>): ConfigStore<object> {
  return {
    read: () => {
      return jsonStore.read()
    },
    parse: (text) => {
      return schemaStore.parse(text)
    },
    // the text of what is written, which nothing keeps
    write: () => {
      return ''
    },
  }
}
