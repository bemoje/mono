import type { DefaultValues } from './DefaultValues'
import type { ICommand } from '@bemoje/cli/ICommand'
import type { Option } from '@bemoje/cli/Option'
import { defaultsKeyOf } from '../../defaultsKeyOf'
import { commandsUpToDeclaring } from './commandsUpToDeclaring'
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
  return commandsUpToDeclaring(option, cmd)
    .map((command) => {
      return defaults[defaultsKeyOf(command)]?.[option.name]
    })
    .find((value) => {
      return value !== undefined
    })
}
