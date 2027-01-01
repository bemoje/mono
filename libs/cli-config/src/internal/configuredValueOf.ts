import type { DefaultValues } from './DefaultValues'
import type { ICommand } from '@bemoje/cli/ICommand'
import type { Option } from '@bemoje/cli/Option'
import { defaultsKeyOf } from '../defaultsKeyOf'
import { findDeclaringCommand } from '@bemoje/cli/findDeclaringCommand'
import { getCommandAndAncestors } from '@bemoje/cli/getCommandAndAncestors'
import { isConfigurable } from '@bemoje/cli/isConfigurable'

/**
 * What the defaults of a config set of an option of the command: the value of the nearest part that has one, from that
 * of the command up to that of the command that declared the option. None of an option that is not configurable on the
 * command.
 */
export function configuredValueOf(
  /** as it holds on the command */
  option: Option,
  cmd: ICommand,
  defaults: DefaultValues = {}
): DefaultValues[string][string] | undefined {
  // a part above may set what is hidden here
  if (!isConfigurable(option)) {
    return undefined
  }
  const line = getCommandAndAncestors(cmd)
  // there is one: the option is of the command
  const declaring = findDeclaringCommand(option, cmd)!
  return line
    .slice(0, line.indexOf(declaring) + 1)
    .map((holder) => {
      return defaults[defaultsKeyOf(holder)]?.[option.name]
    })
    .find((value) => {
      return value !== undefined
    })
}
