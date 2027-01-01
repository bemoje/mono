import type { ICommand } from '@bemoje/cli/ICommand'
import type { Option } from '@bemoje/cli/Option'
import { INDEXED_OPTION_NAMES } from './INDEXED_OPTION_NAMES'

/** The options of the command that builds the index which decide what it holds. */
export function indexOptionsOf(cmd: ICommand): Option[] {
  const names: readonly string[] = INDEXED_OPTION_NAMES
  return cmd.options.filter((option) => {
    return names.includes(option.name)
  })
}
