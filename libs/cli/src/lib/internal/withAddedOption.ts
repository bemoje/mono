import type { Option } from '../../types/Option'
import { withoutShort } from './withoutShort'

/**
 * The options and one that the user adds, which those that are there give way to: it comes in place of one with its
 * long name, and one with its short flag keeps only its long name, as a copy. Only a built-in option can have either,
 * as two options of the user with one name or one flag are refused when the second is added.
 */
export function withAddedOption(options: Option[], added: Option): Option[] {
  const hasShortOfAdded = (option: Option) => added.short !== undefined && option.short === added.short
  const others = options
    .filter((option) => option.long !== added.long)
    .map((option) => (hasShortOfAdded(option) ? withoutShort(option) : option))
  return [...others, added]
}
