import type { CliWithConfig } from '../../types/CliWithConfig'
import type { Command } from '@bemoje/cli/Command'
import type { ConfigPlugin } from '../../types/ConfigPlugin'
import type { ConfigState } from './ConfigState'
import { completedOf } from './completedOf'
import { errorFor } from '../mistakes/errorFor'
import { keptPresetsOf } from '../presets/keptPresetsOf'
import { presetsPluginOf } from '../presets/presetsPluginOf'
import { withDefaultsOf } from '../defaults/withDefaultsOf'
import { withPresetsOf } from '../presets/withPresetsOf'

/** What the config puts on the root, by the state of the plugin. */
export function configPluginOf(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  cli: Command<any, any, any, any>,
  state: ConfigState
): ConfigPlugin {
  return {
    command: state.command,
    get file() {
      return completedOf(cli, state).file
    },
    presetsOf: (cmd) => {
      if (!state.settings.presets) {
        throw new Error(`The config of \`${cli.name}\` takes no presets.`)
      }
      // it has the plugin by now
      return presetsPluginOf(keptPresetsOf(cli as CliWithConfig, state), cmd)
    },
    errorFor: (cmd) => {
      return errorFor(cmd, state)
    },
    withDefaultsOf,
    withPresetsOf,
  }
}
