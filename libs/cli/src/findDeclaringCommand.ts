import type { ICommand } from './types/ICommand'
import type { Option } from './types/Option'
import { getCommandAndAncestors } from './getCommandAndAncestors'

/**
 * The command that an option of the command was added to: itself, or the nearest above it that has the long name.
 * A built-in option and one of your own with that name are two.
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
