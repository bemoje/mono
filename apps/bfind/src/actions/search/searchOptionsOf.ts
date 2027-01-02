import type { GivenOption } from '@bemoje/cli/GivenOption'
import type { ICommand } from '@bemoje/cli/ICommand'
import type { Options } from '@bemoje/cli/Options'
import type { SearchOptions } from './SearchOptions'
import type { PresetsOfLines } from '@bemoje/cli-config/PresetsOfLines'
import { assertSearchNumbers } from './assertSearchNumbers'
import { hasStarOrQuestionMark } from '../../util/hasStarOrQuestionMark'
import { optionValuesOf } from '@bemoje/cli/optionValuesOf'
import { partition } from 'es-toolkit/array/partition'
import { promptOptionsOf } from './promptOptionsOf'

/**
 * What the options and the bare words given say, with each preset of the config read where it is named, and the default
 * of each option that is not given. Throws for a preset that is none or cannot be read, and for a number that its
 * option does not take.
 */
export function searchOptionsOf(
  given: readonly GivenOption[],
  /** the search command, and the presets */
  { cmd, presets }: { cmd: ICommand; presets: PresetsOfLines }
): SearchOptions {
  const expanded = presets.expand(given)
  const values = optionValuesOf(expanded, { defaultsOf: { cmd, options: promptOptionsOf(cmd) } })
  // The cast holds: the options are those the type is made of
  const options = withBareGlobsRead(values) as SearchOptions
  assertSearchNumbers(options)
  return options
}

// Those with a wildcard join the globs of `--glob`, also a default of it. The
// others are found anywhere in the path
function withBareGlobsRead({ globs = [], ...options }: Options): Options {
  const [withWildcard, bareGlobs] = partition(globs as string[], hasStarOrQuestionMark)
  return {
    ...options,
    ...(withWildcard.length > 0 && { glob: [...((options.glob ?? []) as string[]), ...withWildcard] }),
    ...(bareGlobs.length > 0 && { bareGlobs }),
  }
}
