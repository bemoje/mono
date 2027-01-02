import type { ICommand } from './types/ICommand'
import type { Option } from './types/Option'
import { applyOverrides } from './internal/options/applyOverrides'

/**
 * List the options that were added to a command itself, without the options that it inherits. Each has the changes that
 * were made by overrides on the command or on a command above it.
 */
export function getDeclaredOptions(cmd: ICommand): Option[] {
  return cmd.options.map((option) => {
    return applyOverrides(option, cmd)
  })
}
