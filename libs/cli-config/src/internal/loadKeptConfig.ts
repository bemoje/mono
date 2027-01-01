import type { CliWithConfig } from '../types/CliWithConfig'
import type { ConfigFile } from '@bemoje/config/ConfigFile'
import type { DefaultValues } from './DefaultValues'
import { InvalidConfigError } from './InvalidConfigError'
import type { KeptConfig } from './KeptConfig'
import type { Option } from '@bemoje/cli/Option'
import { configurableCommandsOf } from './configurableCommandsOf'
import { isOfTheConfig } from './isOfTheConfig'
import { makeConfigFile } from './makeConfigFile'
import { readDefaultValues } from './readDefaultValues'
import { soundPartOf } from './soundPartOf'
import { toError } from '@bemoje/fn/toError'

/**
 * Makes the config file of the commands and loads it, and sets the defaults that it says on their options, those of
 * each command without a mistake. Without a file none is written. What is wrong with the config is kept.
 */
export function loadKeptConfig(cli: CliWithConfig, kept: KeptConfig): void {
  kept.commands = kept.settings.defaults ? configurableCommandsOf(cli) : undefined
  kept.file = makeConfigFile(cli, kept)
  const content = loadAsFarAsValid(kept, kept.file)
  if (kept.commands) {
    const { defaults = {} } = soundPartOf(content, kept.mistakes, kept.commands)
    replaceDefaults(kept, kept.commands, defaults)
  }
}

// nothing of a config that cannot be read
function loadAsFarAsValid(kept: KeptConfig, file: ConfigFile<object>): unknown {
  try {
    return file.loadOrDefaults()
  } catch (error) {
    const failure = toError(error)
    if (failure instanceof InvalidConfigError) {
      kept.mistakes = failure.mistakes
      return failure.content
    }
    if (!isOfTheConfig(failure)) {
      throw failure
    }
    kept.failure = failure
    return undefined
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
