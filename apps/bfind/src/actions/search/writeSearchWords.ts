import type { GivenOption } from '@bemoje/cli/GivenOption'
import type { ICommand } from '@bemoje/cli/ICommand'
import { findCommand } from '@bemoje/cli/findCommand'
import { writeOptionWords } from '@bemoje/cli/writeOptionWords'

/**
 * The words of the command line of bfind that searches for what is given: the bare words as they are, and each option by
 * its long flag. Where the first bare word is the name of a command of bfind, the search is named before it.
 */
export function writeSearchWords(given: readonly GivenOption[], search: ICommand): string[] {
  const words = writeOptionWords(given, { longNames: true })
  // there is one: the search is a command of bfind
  const isCommandName = words.length > 0 && findCommand(search.parent!, words[0]) !== undefined
  return isCommandName ? [search.name, ...words] : words
}
