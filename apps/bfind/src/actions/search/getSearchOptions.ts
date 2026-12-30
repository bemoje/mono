import { Command } from '@bemoje/cli/Command'
import type { Option } from '@bemoje/cli/Option'
import { addSearchOptions } from './addSearchOptions'

/** The options of `bfind files` that the prompt and a preset take, for where the command line is not at hand. */
export function getSearchOptions(): Option[] {
  return addSearchOptions(new Command('files')).options.filter((option) => {
    return !option.builtin
  })
}
