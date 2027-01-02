import type { Option } from '../../types/Option'
import { haveOneShortFlag } from './haveOneShortFlag'
import { withoutShort } from './withoutShort'

/**
 * Adds an option of the user to a list, and makes a built-in option give way to it. A built-in option with the same
 * long flag is left out, and a copy of one with the same short flag has only its long flag.
 *
 * No other option can have one of these flags: adding a second option of the user with the same flag is an error
 * earlier on.
 */
export function withAddedOption(options: readonly Option[], added: Option): Option[] {
  const others = options
    .filter((option) => {
      return option.long !== added.long
    })
    .map((option) => {
      return haveOneShortFlag(option, added) ? withoutShort(option) : option
    })
  return [...others, added]
}
