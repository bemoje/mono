import type { Option } from '../../types/Option'
import { canBeTurnedOff } from './canBeTurnedOff'

/**
 * Gives the flag that turns an option off, such as `--no-color`, as the help shows it.
 *
 * It is undefined for an option that cannot be turned off, for a built-in option and an option with an action, and when
 * another option has that long flag.
 */
export function negationOf(option: Option, options: readonly Option[]): string | undefined {
  const { long, builtin, action } = option
  const isTaken = options.some((other) => {
    return other.long === `no-${long}`
  })
  return canBeTurnedOff(option) && !builtin && !action && !isTaken ? `--no-${long}` : undefined
}
