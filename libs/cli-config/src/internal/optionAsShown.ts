import type { KeptConfig } from './KeptConfig'
import type { Option } from '@bemoje/cli/Option'

/**
 * The option as the help says it: `--presets` with the names of the presets as its choices, and one whose default the
 * config replaced without the words for that of the app.
 */
export function optionAsShown(
  option: Option,
  { presetsCommand, presetNames, replacedDefaults }: KeptConfig
): Option {
  const namesPresets = option.long === 'presets' && presetsCommand?.options.includes(option)
  return {
    ...option,
    ...(replacedDefaults.has(option) && { defaultValueDescription: undefined }),
    ...(namesPresets && presetNames?.length && { choices: presetNames }),
  }
}
