import type { GivenOption } from '@bemoje/cli/GivenOption'
import type { PresetsConfig } from '@bemoje/cli-config/PresetsConfig'
import type { SearchOptions } from './SearchOptions'
import { optionValuesOf } from '@bemoje/cli/optionValuesOf'
import { config } from '../../config'

/**
 * What the options given say, with each preset of the config read where it is named. Throws for a preset that is none
 * or cannot be read.
 */
export function searchOptionsOf(given: readonly GivenOption[], presetsConfig: PresetsConfig): SearchOptions {
  // The cast holds: the options are those the type is made of
  return optionValuesOf(config.presets.expand(given, presetsConfig)) as SearchOptions
}
