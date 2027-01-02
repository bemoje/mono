import type { ICommand } from './types/ICommand'
import type { Option } from './types/Option'
import { applyOverrides } from './internal/options/applyOverrides'
import { findDeclaringCommand } from './findDeclaringCommand'
import { isConfigurable } from './isConfigurable'

/**
 * Whether an option can have an environment variable on a command. It has to be configurable on two commands, with the
 * overrides of each: on the command itself, and on the command that declares the option, whose name is in the variable.
 *
 * Use it for a value source that, like the environment, has one value for the option on every command. For a config
 * file or a preset, {@link isConfigurable} is enough: it looks at one option, and says which options are configurable.
 *
 * For an option that the command does not have, the result is false.
 */
export function isConfigurableOn(option: Pick<Option, 'long' | 'builtin'>, cmd: ICommand): boolean {
  const declaring = findDeclaringCommand(option, cmd)
  const declared = declaring?.options.find(({ long }) => {
    return long === option.long
  })
  if (!declaring || !declared) {
    return false
  }
  return [declaring, cmd].every((command) => {
    return isConfigurable(applyOverrides(declared, command))
  })
}
