import type { DefaultValues } from './DefaultValues'
import type { ICommand } from '@bemoje/cli/ICommand'
import type { Option } from '@bemoje/cli/Option'
import { defaultsKeyOf } from '../../defaultsKeyOf'
import { commandsUpToDeclaring } from './commandsUpToDeclaring'
import { isConfigurable } from '@bemoje/cli/isConfigurable'

/**
 * Finds the value that the defaults of a config set for an option on a command. The section of the command itself is
 * looked at first, then the sections of the commands above it, up to the command that declares the option. The first
 * value that is found wins.
 *
 * An option that is not configurable on the command has no value here.
 */
export function configuredValueOf(
  /** The option with the overrides of the command. */
  option: Option,
  cmd: ICommand,
  defaults: DefaultValues = {}
): DefaultValues[string][string] | undefined {
  // the section of a command above may set an option that is hidden from the
  // config on this command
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
