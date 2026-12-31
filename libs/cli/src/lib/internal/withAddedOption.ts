import type { Option } from '../../types/Option'
import { shortFlagsOf } from './shortFlagsOf'
import { withoutShort } from './withoutShort'

/**
 * The options and one that the user adds, which those that are there give way to: it comes in place of one with its
 * long name, and one with its short flag keeps only its long name, as a copy. Only a built-in option can have either,
 * as two options of the user with one name or one letter are refused when the second is added.
 */
export function withAddedOption(options: readonly Option[], added: Option): Option[] {
  const lettersOfAdded = shortFlagsOf(added)
  const hasShortOfAdded = (option: Option) => {
    return option.short !== undefined && lettersOfAdded.includes(option.short)
  }
  const others = options
    .filter((option) => {
      return option.long !== added.long
    })
    .map((option) => {
      return hasShortOfAdded(option) ? withoutShort(option) : option
    })
  return [...others, added]
}
