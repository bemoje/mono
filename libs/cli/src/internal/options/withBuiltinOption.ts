import type { Option } from '../../types/Option'
import { haveOneShortFlag } from './haveOneShortFlag'
import { withoutShort } from './withoutShort'

/**
 * Adds a built-in option to a list, where it gives way to the options that are there. It is not added when an option of
 * the user has its long flag, and it loses its short flag when another option has that.
 *
 * It replaces a built-in option with the same long flag.
 */
export function withBuiltinOption(options: readonly Option[], builtin: Option): Option[] {
  const isReplaced = options.some((option) => {
    return option.long === builtin.long && !option.builtin
  })
  if (isReplaced) {
    return [...options]
  }
  const others = options.filter((option) => {
    return option.long !== builtin.long
  })
  const isShortTaken = others.some((option) => {
    return haveOneShortFlag(builtin, option)
  })
  return [...others, isShortTaken ? withoutShort(builtin) : builtin]
}
