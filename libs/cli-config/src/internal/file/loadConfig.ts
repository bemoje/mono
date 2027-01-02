import type { CliWithConfig } from '../../types/CliWithConfig'
import type { ConfigState } from './ConfigState'
import { configurableCommandsOf } from '../defaults/configurableCommandsOf'
import { loadAsFarAsValid } from './loadAsFarAsValid'
import { makeConfigFile } from './makeConfigFile'
import { makeConfigReader } from './makeConfigReader'
import { commandsAcceptingPresets } from '../presets/commandsAcceptingPresets'
import { soundContentOf } from '../mistakes/soundContentOf'

/**
 * Loads the config for the first time, and sets what the `state` has from then on: the config file, the defaults
 * without a mistake, the commands that take presets, and the mistakes.
 *
 * It writes nothing, because it is not known yet which command runs.
 */
export function loadConfig(cli: CliWithConfig, state: ConfigState): void {
  const commands = state.settings.defaults ? configurableCommandsOf(cli) : undefined
  // the upgrade of the app runs while the file is read, and must find no
  // default of the config then
  state.defaults = undefined
  state.commandsAcceptingPresets = state.settings.presets ? commandsAcceptingPresets(cli, state) : undefined
  const file = makeConfigFile(cli, state, commands)
  const reader = makeConfigReader(cli, state, commands)
  state.ready = { file, reader, commands }
  const content = loadAsFarAsValid(state, reader)
  state.defaults = commands && soundContentOf(content, state.mistakes, commands).defaults
}
