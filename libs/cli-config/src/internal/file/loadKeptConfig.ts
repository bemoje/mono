import type { CliWithConfig } from '../../types/CliWithConfig'
import type { KeptConfig } from './KeptConfig'
import { configurableCommandsOf } from '../defaults/configurableCommandsOf'
import { loadAsFarAsValid } from './loadAsFarAsValid'
import { makeConfigFile } from './makeConfigFile'
import { soundPartOf } from '../mistakes/soundPartOf'

/**
 * Makes the config file of the commands and reads it, and keeps the defaults that it sets, those of each command
 * without a mistake. Nothing is written, as the command that runs is not known yet. What is wrong with the config is
 * kept.
 */
export function loadKeptConfig(cli: CliWithConfig, kept: KeptConfig): void {
  kept.commands = kept.settings.defaults ? configurableCommandsOf(cli) : undefined
  // none while the file is read, as for an upgrade that asks for one
  kept.defaults = undefined
  kept.file = makeConfigFile(cli, kept)
  kept.reader = makeConfigFile(cli, kept, { isReadOnly: true })
  const content = loadAsFarAsValid(kept, kept.reader)
  kept.defaults = kept.commands && soundPartOf(content, kept.mistakes, kept.commands).defaults
}
