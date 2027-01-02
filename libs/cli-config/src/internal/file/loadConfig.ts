import type { CliWithConfig } from '../../types/CliWithConfig'
import type { ConfigState } from './ConfigState'
import { configurableCommandsOf } from '../defaults/configurableCommandsOf'
import { loadAsFarAsValid } from './loadAsFarAsValid'
import { makeConfigFile } from './makeConfigFile'
import { makeConfigReader } from './makeConfigReader'
import { commandsAcceptingPresets } from '../presets/commandsAcceptingPresets'
import { soundContentOf } from '../mistakes/soundContentOf'

/**
 * Makes the config file of the commands and reads it, and keeps the defaults that it sets, those of each command
 * without a mistake. Nothing is written, as the command that runs is not known yet. What is wrong with the config is
 * kept.
 */
export function loadConfig(cli: CliWithConfig, state: ConfigState): void {
  const commands = state.settings.defaults ? configurableCommandsOf(cli) : undefined
  // none while the file is read, as for an upgrade that asks for one
  state.defaults = undefined
  state.commandsAcceptingPresets = state.settings.presets ? commandsAcceptingPresets(cli, state) : undefined
  const file = makeConfigFile(cli, state, commands)
  const reader = makeConfigReader(cli, state, commands)
  state.ready = { file, reader, commands }
  const content = loadAsFarAsValid(state, reader)
  state.defaults = commands && soundContentOf(content, state.mistakes, commands).defaults
}
