import { Command } from '@bemoje/cli/Command'
import type { Option } from '@bemoje/cli/Option'
import { addRemovedOptions } from '../../src/actions/search/removedOptions'
import { addSearchOptions } from '../../src/actions/search/addSearchOptions'

/** A command with the literals and the options of a search, and those that are gone. */
export function commandWithSearchOptions(): Command {
  return addRemovedOptions(addSearchOptions(new Command('search')))
}

/** The options of a search, without the built-in ones and those of presets. */
export function searchOptions(): Option[] {
  return commandWithSearchOptions().options.filter((option) => {
    return !option.builtin && !option.action
  })
}
