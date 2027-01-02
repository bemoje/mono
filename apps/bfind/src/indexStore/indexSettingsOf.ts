import type { ParsedOption } from '@bemoje/cli/ParsedOption'
import type { ICommand } from '@bemoje/cli/ICommand'
import type { IndexSettings } from './IndexSettings'
import { indexOptionsOf } from './indexOptionsOf'
import { optionValuesOf } from '@bemoje/cli/optionValuesOf'

/**
 * What a build of the index goes by: the options given, and the default of each. The includes given add to their
 * default, but for `--without-default-include`, where they take its place as the root directories of before did.
 */
export function indexSettingsOf(given: readonly ParsedOption[], cmd: ICommand): IndexSettings {
  const options = indexOptionsOf(cmd)
  // the casts hold: the options are those the type is made of
  const settings = optionValuesOf(given, { defaultsOf: { cmd, options } }) as IndexSettings
  if (!settings.withoutDefaultInclude) {
    return settings
  }
  const replacing = options.map((option) => {
    return option.name === 'include' ? { ...option, addsToDefault: false } : option
  })
  return optionValuesOf(given, { defaultsOf: { cmd, options: replacing } }) as IndexSettings
}
