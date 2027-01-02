import type { CliWithConfig } from '../../types/CliWithConfig'
import type { Command } from '@bemoje/cli/Command'
import type { ConfigApi } from '../../types/ConfigApi'
import type { ConfigState } from './ConfigState'
import { readyStateOf } from './readyStateOf'
import { errorFor } from '../mistakes/errorFor'
import { createPresetStore } from '../presets/createPresetStore'
import { presetsOnCommand } from '../presets/presetsOnCommand'
import { withDefaultsOf } from '../defaults/withDefaultsOf'
import { withPresetsOf } from '../presets/withPresetsOf'
import type { config } from '../../config'

/** Creates the object that the `config` plugin offers to other code. Its members use the `state` of the plugin. */
export function createConfigApi(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  cli: Command<any, any, any, any>,
  state: ConfigState
): ConfigApi {
  return {
    command: state.command,
    get file() {
      return readyStateOf(cli, state).file
    },
    presetsOf: (cmd) => {
      if (!state.settings.presets) {
        throw new Error(`The config of \`${cli.name}\` takes no presets.`)
      }
      // the root has the plugin when this is called, which its type does not
      // say
      return presetsOnCommand(createPresetStore(cli as CliWithConfig, state), cmd)
    },
    errorFor: (cmd) => {
      return errorFor(cmd, state)
    },
    withDefaultsOf,
    withPresetsOf,
  }
}
