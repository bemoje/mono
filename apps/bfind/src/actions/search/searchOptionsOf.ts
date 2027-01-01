import type { GivenOption } from '@bemoje/cli/GivenOption'
import type { PresetsConfig } from '@bemoje/cli-config/PresetsConfig'
import type { SearchOptions } from './SearchOptions'
import { optionValuesOf } from '@bemoje/cli/optionValuesOf'
import { presets } from '../../presets'

/**
 * What the options given say, with the default preset of the config before them and each preset read where it is
 * named. Throws for a preset that is none or cannot be read.
 */
export function searchOptionsOf(given: readonly GivenOption[], config: PresetsConfig): SearchOptions {
  // The cast holds: the options are those the type is made of
  return optionValuesOf(presets.expand(given, config)) as SearchOptions
}
