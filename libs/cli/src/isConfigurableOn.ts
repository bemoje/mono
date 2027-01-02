import type { ICommand } from './types/ICommand'
import type { Option } from './types/Option'
import { applyOverrides } from './internal/options/applyOverrides'
import { findDeclaringCommand } from './findDeclaringCommand'
import { isConfigurable } from './isConfigurable'

/**
 * Whether an option of a command can have an environment variable. The option has to be configurable both on the
 * command that declares it and on the command itself, with the overrides of each. For an option that the command does
 * not have, the result is false.
 *
 * {@link isConfigurable} says which options are configurable.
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
