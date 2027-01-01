import type { Option } from '../../types/Option'
import { haveOneShortFlag } from './haveOneShortFlag'
import { withoutShort } from './withoutShort'

/**
 * The options and a built-in one, which gives way to those that are there: it is left out where one of the user has its
 * long name, and keeps only its long name where one has its short flag. It comes in place of a built-in one with its
 * long name.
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
