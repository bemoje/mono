import type { ICommand } from './types/ICommand'
import type { Option } from './types/Option'
import { resolveCommandOptions } from './lib/internal/resolveCommandOptions'

/**
 * Returns the options that apply to a command: its own (`cmd.options`) and those it inherits, the options of the root
 * first. A built-in option (--help, --debug, --version) gives way to an option with its long name or its short flag.
 */
export function getCommandOptions(cmd: ICommand): Option[] {
  return resolveCommandOptions(cmd).map((resolved) => resolved.option)
}
