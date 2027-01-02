import type { ICommand } from '@bemoje/cli/ICommand'
import type { Options } from '@bemoje/cli/Options'
import type { ParsedInput } from '@bemoje/cli/ParsedInput'
import type { SearchOptions } from './SearchOptions'
import type { PresetParser } from '@bemoje/cli-config/PresetParser'
import { assertSearchNumbers } from './assertSearchNumbers'
import { hasWildcardInEach } from '../../util/hasWildcardInEach'
import { optionValuesOf } from '@bemoje/cli/optionValuesOf'
import { partition } from 'es-toolkit/array/partition'
import { promptOptionsOf } from './promptOptionsOf'

/**
 * What the globs and options given say, with each preset of the config read where it is named, and the default of each
 * option that is not given. Throws for a preset that is none or cannot be parsed, and for a number that its option does
 * not take.
 */
export function searchOptionsOf(
  input: ParsedInput,
  /** the search command, and the presets */
  { cmd, presets }: { cmd: ICommand; presets: PresetParser }
): SearchOptions {
  const { options, args } = presets.expand(input)
  const values = optionValuesOf(options, { defaultsOf: { cmd, options: promptOptionsOf(cmd) } })
  // The cast holds: the options are those the type is made of
  const searchOptions = withArgumentGlobsSplit(values, args) as SearchOptions
  assertSearchNumbers(searchOptions)
  return searchOptions
}

// A glob that was typed without an option is added to the globs of `--glob`
// when every alternative has a wildcard. Any other glob has an alternative that
// is found anywhere in a path
function withArgumentGlobsSplit(options: Options, argumentGlobs: readonly string[]): Options {
  const [withWildcard, anywhereGlobs] = partition(argumentGlobs, hasWildcardInEach)
  return {
    ...options,
    ...(withWildcard.length > 0 && { glob: [...((options.glob ?? []) as string[]), ...withWildcard] }),
    ...(anywhereGlobs.length > 0 && { anywhereGlobs }),
  }
}
