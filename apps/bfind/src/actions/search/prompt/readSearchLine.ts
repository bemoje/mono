import type { GivenOption } from '@bemoje/cli/GivenOption'
import type { Option } from '@bemoje/cli/Option'
import { readOptions } from '@bemoje/cli/readOptions'
import { splitWords } from '@bemoje/cli-config/splitWords'

/**
 * The options given in a line typed in the prompt of a search, where an option is only a word of its own or one with
 * its value. Throws for a quote that is not closed and for an option that is wrong.
 */
export function readSearchLine(line: string, options: readonly Option[]): GivenOption[] {
  const { given, errors } = readOptions(splitWords(line), options, { wholeWords: true })
  if (errors.length) {
    throw new Error(
      errors
        .map(({ message }) => {
          return message
        })
        .join('\n')
    )
  }
  return given
}
