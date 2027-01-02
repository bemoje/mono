import type { GivenOption } from '@bemoje/cli/GivenOption'
import type { ICommand } from '@bemoje/cli/ICommand'
import type { Options } from '@bemoje/cli/Options'
import type { SearchOptions } from './SearchOptions'
import type { PresetsOfLines } from '@bemoje/cli-config/PresetsOfLines'
import { alternativesOfGlob } from '../../util/alternativesOfGlob'
import { assertSearchNumbers } from './assertSearchNumbers'
import { hasStarOrQuestionMark } from '../../util/hasStarOrQuestionMark'
import { optionValuesOf } from '@bemoje/cli/optionValuesOf'
import { partition } from 'es-toolkit/array/partition'
import { promptOptionsOf } from './promptOptionsOf'
import { splitNegation } from '../../util/splitNegation'

/**
 * What the globs and options given say, with each preset of the config read where it is named, and the default of each
 * option that is not given. Throws for a preset that is none or cannot be read, and for a number that its option does
 * not take.
 */
export function searchOptionsOf(
  given: readonly GivenOption[],
  /** the search command, and the presets */
  { cmd, presets }: { cmd: ICommand; presets: PresetsOfLines }
): SearchOptions {
  const expanded = presets.expand(given)
  const values = optionValuesOf(expanded, { defaultsOf: { cmd, options: promptOptionsOf(cmd) } })
  // The cast holds: the options are those the type is made of
  const options = withArgumentGlobsSplit(values) as SearchOptions
  assertSearchNumbers(options)
  return options
}

// Of the globs given without an option, those with a wildcard in every
// alternative join the globs of `--glob`, also a default of it. Each other has
// an alternative that is found anywhere in the path
function withArgumentGlobsSplit({ globs: argumentGlobs = [], ...options }: Options): Options {
  const [withWildcard, anywhereGlobs] = partition(argumentGlobs as string[], isGlobAsAWhole)
  return {
    ...options,
    ...(withWildcard.length > 0 && { glob: [...((options.glob ?? []) as string[]), ...withWildcard] }),
    ...(anywhereGlobs.length > 0 && { anywhereGlobs }),
  }
}

function isGlobAsAWhole(written: string): boolean {
  return alternativesOfGlob(splitNegation(written).pattern).every(hasStarOrQuestionMark)
}
