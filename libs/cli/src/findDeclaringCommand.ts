import type { ICommand } from './types/ICommand'
import type { Option } from './types/Option'
import { getCommandAndAncestors } from './getCommandAndAncestors'

/**
 * Find the command that an option of a command was added to: the command itself, or else the nearest command above it
 * that declares an option with that long flag.
 *
 * A built-in option and an option of your own are never the same one, also when they have the same long flag.
 */
export function findDeclaringCommand(
  { long, builtin }: Pick<Option, 'long' | 'builtin'>,
  cmd: ICommand
): ICommand | undefined {
  return getCommandAndAncestors(cmd).find(({ options }) => {
    return options.some((option) => {
      return option.long === long && !option.builtin === !builtin
    })
  })
}
