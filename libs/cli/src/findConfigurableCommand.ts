import type { ICommand } from './types/ICommand'
import type { Option } from './types/Option'
import { applyOverrides } from './internal/options/applyOverrides'
import { findDeclaringCommand } from './findDeclaringCommand'
import { isConfigurable } from './isConfigurable'

/**
 * The command that declared the option of the command, which names its environment variable. Undefined when the option
 * may not be set for good, as it holds there or on the command.
 */
export function findConfigurableCommand(
  option: Pick<Option, 'long' | 'builtin'>,
  cmd: ICommand
): ICommand | undefined {
  const declaring = findDeclaringCommand(option, cmd)
  const declared = declaring?.options.find(({ long }) => {
    return long === option.long
  })
  const isSet =
    declared &&
    [declaring!, cmd].every((holder) => {
      return isConfigurable(applyOverrides(declared, holder))
    })
  return isSet ? declaring : undefined
}
