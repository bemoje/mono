import type { CliWithConfig } from '../../types/CliWithConfig'
import type { CommandWithDefaults } from '../defaults/CommandWithDefaults'
import type { ConfigFile } from '@bemoje/config/ConfigFile'
import type { ConfigState } from './ConfigState'
import type { ConfigStore } from '@bemoje/config/ConfigStore'
import { configFileOf } from './configFileOf'

/**
 * Creates a config file for reading only. It writes neither the file, nor the schema beside it, nor a copy. Loading it
 * throws for a config with a mistake, and adds no list to the content.
 */
export function makeConfigReader(
  cli: CliWithConfig,
  state: ConfigState,
  commands: ReadonlyMap<string, CommandWithDefaults> | undefined
): ConfigFile<object> {
  return configFileOf(cli, state, commands, { storedBy: readOnlyStoreOf })
}

// the store with the schema writes the schema when it reads, so it is used only
// to parse
function readOnlyStoreOf(jsonStore: ConfigStore<object>, schemaStore: ConfigStore<object>): ConfigStore<object> {
  return {
    read: () => {
      return jsonStore.read()
    },
    parse: (text) => {
      return schemaStore.parse(text)
    },
    // the text that was written, which nothing uses here
    write: () => {
      return ''
    },
  }
}
