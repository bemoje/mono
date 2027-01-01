import type { GivenOption } from '@bemoje/cli/GivenOption'
import type { ICommand } from '@bemoje/cli/ICommand'
import type { SearchOptions } from './SearchOptions'
import { assertNotBelowZero } from '../../util/assertNotBelowZero'
import { assertWhole } from '../../util/assertWhole'
import { optionValuesOf } from '@bemoje/cli/optionValuesOf'
import { presetsOf } from '@bemoje/cli-config/presetsOf'
import { promptOptionsOf } from './promptOptionsOf'

/**
 * What the options given say, with each preset of the config read where it is named, and the default of each option
 * that is not given. Throws for a preset that is none or cannot be read, and for a number that its option does not take.
 */
export function searchOptionsOf(
  given: readonly GivenOption[],
  /** the search command, and the line of each preset by its name */
  { cmd, presets }: { cmd: ICommand; presets: Readonly<Record<string, string>> }
): SearchOptions {
  const expanded = presetsOf(cmd, presets).expand(given)
  // The cast holds: the options are those the type is made of
  const options = optionValuesOf(expanded, { defaultsOf: promptOptionsOf(cmd) }) as SearchOptions
  assertNotBelowZero('--max-prompt-results', options.maxPromptResults)
  assertWhole('--max-prompt-results', options.maxPromptResults)
  assertNotBelowZero('--content-search-max-size-mb', options.contentSearchMaxSizeMb)
  assertNotBelowZero('--reindex-after-minutes', options.reindexAfterMinutes)
  return options
}
