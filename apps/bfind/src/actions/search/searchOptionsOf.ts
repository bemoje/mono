import type { GivenOption } from '@bemoje/cli/GivenOption'
import type { PresetsConfig } from '@bemoje/cli-config/PresetsConfig'
import type { SearchOptions } from './SearchOptions'
import { optionValuesOf } from '@bemoje/cli/optionValuesOf'
import { config } from '../../config'

/**
 * What the options given say, with each preset of the config read where it is named, and the default of each option
 * that is not given. Throws for a preset that is none or cannot be read.
 */
export function searchOptionsOf(given: readonly GivenOption[], presetsConfig: PresetsConfig): SearchOptions {
  // The cast holds: the options are those the type is made of
  const { presets } = config
  const expanded = presets.expand(given, presetsConfig)
  return optionValuesOf(expanded, { defaultsOf: presets.options }) as SearchOptions
}
