import type { CliWithConfig } from '../types/CliWithConfig'
import type { DefaultValues } from './DefaultValues'
import type { KeptConfig } from './KeptConfig'
import type { Option } from '@bemoje/cli/Option'
import { configurableCommandsOf } from './configurableCommandsOf'
import { loadAsFarAsValid } from './loadAsFarAsValid'
import { makeConfigFile } from './makeConfigFile'
import { readDefaultValues } from './readDefaultValues'
import { soundPartOf } from './soundPartOf'

/**
 * Makes the config file of the commands and reads it, and sets the defaults that it says on their options, those of
 * each command without a mistake. Nothing is written, as the command that runs is not known yet. What is wrong with
 * the config is kept.
 */
export function loadKeptConfig(cli: CliWithConfig, kept: KeptConfig): void {
  kept.commands = kept.settings.defaults ? configurableCommandsOf(cli) : undefined
  // before the defaults are replaced: the file's schema says those of the app
  kept.file = makeConfigFile(cli, kept)
  kept.reader = makeConfigFile(cli, kept, { isReadOnly: true })
  const content = loadAsFarAsValid(kept, kept.reader)
  if (kept.commands) {
    const { defaults = {} } = soundPartOf(content, kept.mistakes, kept.commands)
    replaceDefaults(kept, kept.commands, defaults)
  }
}

// in place: on the options that the commands read by
function replaceDefaults(
  { replacedDefaults }: KeptConfig,
  commands: ReadonlyMap<string, readonly Option[]>,
  defaults: DefaultValues
): void {
  for (const { option, value } of readDefaultValues(commands, defaults)) {
    replacedDefaults.set(option, option.defaultValue)
    option.defaultValue = value
  }
}
