import type { ConfigFile } from '@bemoje/config/ConfigFile'
import type { DefaultValues } from './DefaultValues'
import type { ICommand } from '@bemoje/cli/ICommand'
import type { KeptConfig } from './KeptConfig'
import type { Option } from '@bemoje/cli/Option'
import { configurableCommandsOf } from './configurableCommandsOf'
import { isOfTheConfig } from './isOfTheConfig'
import { makeConfigFile } from './makeConfigFile'
import { readDefaultValues } from './readDefaultValues'
import { toError } from '@bemoje/fn/toError'

type Content = { defaults?: DefaultValues; presets?: Record<string, string> }

/**
 * Makes the config file of the commands and loads it, and sets the defaults that it says on their options. Without a
 * file none is written. A config that is not valid leaves the defaults of the app, and its failure is kept.
 */
export function loadKeptConfig(cli: ICommand, kept: KeptConfig): void {
  const commands = kept.settings.defaults ? configurableCommandsOf(cli) : undefined
  const file = makeConfigFile(cli, kept, commands)
  kept.file = file
  const content = loadIfValid(kept, file)
  if (!content) {
    return
  }
  if (commands) {
    // with defaults the schema fills them in
    replaceDefaults(kept, commands, content.defaults!)
  }
  kept.presetNames = Object.keys(content.presets ?? {})
}

function loadIfValid(kept: KeptConfig, file: ConfigFile<object>): Content | undefined {
  try {
    return file.loadOrDefaults() as Content
  } catch (error) {
    const failure = toError(error)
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
