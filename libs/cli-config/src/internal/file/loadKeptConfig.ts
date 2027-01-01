import type { CliWithConfig } from '../../types/CliWithConfig'
import type { ConfigState } from './ConfigState'
import { configurableCommandsOf } from '../defaults/configurableCommandsOf'
import { loadAsFarAsValid } from './loadAsFarAsValid'
import { makeConfigFile } from './makeConfigFile'
import { soundPartOf } from '../mistakes/soundPartOf'

/**
 * Makes the config file of the commands and reads it, and keeps the defaults that it sets, those of each command
 * without a mistake. Nothing is written, as the command that runs is not known yet. What is wrong with the config is
 * kept.
 */
export function loadKeptConfig(cli: CliWithConfig, state: ConfigState): void {
  state.commands = state.settings.defaults ? configurableCommandsOf(cli) : undefined
  // none while the file is read, as for an upgrade that asks for one
  state.defaults = undefined
  state.file = makeConfigFile(cli, state)
  state.reader = makeConfigFile(cli, state, { isReadOnly: true })
  const content = loadAsFarAsValid(state, state.reader)
  state.defaults = state.commands && soundPartOf(content, state.mistakes, state.commands).defaults
}
