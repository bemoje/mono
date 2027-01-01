import type { Option } from '../../types/Option'
import { canBeTurnedOff } from './canBeTurnedOff'

/**
 * The word that turns the option off, if the help says it: none for one that only does something, nor where another of
 * the options has that name and is then what is read
 */
export function negationOf(option: Option, options: readonly Option[]): string | undefined {
  const { long, builtin, action } = option
  const isTaken = options.some((other) => {
    return other.long === `no-${long}`
  })
  return canBeTurnedOff(option) && !builtin && !action && !isTaken ? `--no-${long}` : undefined
}
