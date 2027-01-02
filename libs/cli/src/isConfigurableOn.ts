import type { ICommand } from './types/ICommand'
import type { Option } from './types/Option'
import { applyOverrides } from './internal/options/applyOverrides'
import { findDeclaringCommand } from './findDeclaringCommand'
import { isConfigurable } from './isConfigurable'

/**
 * Whether an option of the command may be set for good, as it holds on the command that declared it and on this one.
 * Not one that the command does not have.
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
