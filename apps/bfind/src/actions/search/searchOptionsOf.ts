import type { GivenOption } from '@bemoje/cli/GivenOption'
import type { ICommand } from '@bemoje/cli/ICommand'
import type { SearchOptions } from './SearchOptions'
import type { PresetsOfLines } from '@bemoje/cli-config/PresetsOfLines'
import { assertSearchNumbers } from './assertSearchNumbers'
import { optionValuesOf } from '@bemoje/cli/optionValuesOf'
import { promptOptionsOf } from './promptOptionsOf'

/**
 * What the options given say, with each preset of the config read where it is named, and the default of each option
 * that is not given. Throws for a preset that is none or cannot be read, and for a number that its option does not take.
 */
export function searchOptionsOf(
  given: readonly GivenOption[],
  /** the search command, and the presets */
  { cmd, presets }: { cmd: ICommand; presets: PresetsOfLines }
): SearchOptions {
  const expanded = presets.expand(given)
  // The cast holds: the options are those the type is made of
  const options = optionValuesOf(expanded, { defaultsOf: { cmd, options: promptOptionsOf(cmd) } }) as SearchOptions
  assertSearchNumbers(options)
  return options
}
