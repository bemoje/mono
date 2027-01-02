import type { CliWithConfig } from '../../types/CliWithConfig'
import type { CommandWithDefaults } from '../defaults/CommandWithDefaults'
import type { ConfigFile } from '@bemoje/config/ConfigFile'
import type { ConfigMistake } from '../../types/ConfigMistake'
import type { ConfigSettings } from '../../types/ConfigSettings'
import type { ConfigState } from './ConfigState'
import { configFileOf } from './configFileOf'
import { withListsWritten } from '../defaults/withListsWritten'

/**
 * Creates the config file that is written. Saving it also saves a copy of the config and the schema beside the file,
 * and writes the whole list of each option that adds to its default.
 *
 * Loading it throws for a config with a mistake. `kind` can say which mistakes that holds for.
 */
export function makeConfigFile(
  cli: CliWithConfig,
  state: ConfigState,
  commands: ReadonlyMap<string, CommandWithDefaults> | undefined,
  kind: { isFatal?: (mistake: ConfigMistake) => boolean; upgrade?: ConfigSettings['upgrade'] } = {}
): ConfigFile<object> {
  return configFileOf(cli, state, commands, {
    ...kind,
    history: state.history,
    withMore:
      commands &&
      ((content) => {
        return withListsWritten(content, commands)
      }),
  })
}
