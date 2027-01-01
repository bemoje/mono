import type { ICommand } from './types/ICommand'
import type { Option } from './types/Option'
import { applyOverrides } from './lib/internal/applyOverrides'
import { findDeclaringCommand } from './findDeclaringCommand'
import { isConfigurable } from './isConfigurable'

/**
 * The command that a config or an environment variable sets the option of the command by: the one that declared it.
 * Undefined when the option may not be set for good, as it holds there or on the command.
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
