import { Command } from '@bemoje/cli/Command'
import type { Option } from '@bemoje/cli/Option'
import { addSearchOptions } from '../../src/actions/search/addSearchOptions'

/** A command with the literals and the options of a search. */
export function commandWithSearchOptions(): Command {
  return addSearchOptions(new Command('search'))
}

/** The options of a search, without the built-in ones and those of presets. */
export function searchOptions(): Option[] {
  return commandWithSearchOptions().options.filter((option) => {
    return !option.builtin
  })
}
