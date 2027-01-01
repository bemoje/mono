import { Command } from '@bemoje/cli/Command'
import type { Option } from '@bemoje/cli/Option'
import { addSearchOptions } from '../../src/actions/search/addSearchOptions'

/** The options of a search, without the built-in ones and those of presets. */
export function searchOptions(): Option[] {
  return addSearchOptions(new Command('search')).options.filter((option) => {
    return !option.builtin
  })
}
