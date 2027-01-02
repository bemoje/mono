import type { ParsedOption } from '@bemoje/cli/ParsedOption'
import type { ICommand } from '@bemoje/cli/ICommand'
import type { IndexSettings } from './IndexSettings'
import { indexOptionsOf } from './indexOptionsOf'
import { optionValuesOf } from '@bemoje/cli/optionValuesOf'

/**
 * Gives the settings that the index is built with: the value of each option that was typed, and the default of every
 * other option.
 *
 * The typed includes are added to the default of `--include`. With `--without-default-include`, they replace it, as the
 * root directories of an earlier version did.
 */
export function indexSettingsOf(given: readonly ParsedOption[], cmd: ICommand): IndexSettings {
  const options = indexOptionsOf(cmd)
  // the casts hold, because the type has the same options
  const settings = optionValuesOf(given, { defaultsOf: { cmd, options } }) as IndexSettings
  if (!settings.withoutDefaultInclude) {
    return settings
  }
  const replacing = options.map((option) => {
    return option.name === 'include' ? { ...option, addsToDefault: false } : option
  })
  return optionValuesOf(given, { defaultsOf: { cmd, options: replacing } }) as IndexSettings
}
