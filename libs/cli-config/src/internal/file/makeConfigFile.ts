import type { CliWithConfig } from '../../types/CliWithConfig'
import type { CommandWithDefaults } from '../defaults/CommandWithDefaults'
import type { ConfigFile } from '@bemoje/config/ConfigFile'
import type { ConfigMistake } from '../../types/ConfigMistake'
import type { ConfigSettings } from '../../types/ConfigSettings'
import type { ConfigState } from './ConfigState'
import { configFileOf } from './configFileOf'
import { withListsWritten } from '../defaults/withListsWritten'

/**
 * The config file of the CLI: it keeps a history, and writes the schema beside it and the lists that add to a default.
 * It refuses a content with a mistake, unless it is told which mistakes to refuse.
 */
export function makeConfigFile(
  cli: CliWithConfig,
  state: ConfigState,
  commands: ReadonlyMap<string, CommandWithDefaults> | undefined,
  kind: { isRefused?: (mistake: ConfigMistake) => boolean; upgrade?: ConfigSettings['upgrade'] } = {}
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
