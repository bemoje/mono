import type { ICommand } from './types/ICommand'
import type { Option } from './types/Option'
import type { getCommandOptions } from './getCommandOptions'
import { applyOverrides } from './internal/options/applyOverrides'

/**
 * List the options that were added to a command itself, without the options that it inherits. Each has the changes that
 * were made by overrides on the command or on a command above it.
 *
 * The list of options on the command itself has the same options as they were declared, without those changes. To get
 * the inherited options too, use `getCommandOptions`.
 */
export function getDeclaredOptions(cmd: ICommand): Option[] {
  return cmd.options.map((option) => {
    return applyOverrides(option, cmd)
  })
}
