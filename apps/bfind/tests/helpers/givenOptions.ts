import type { ParsedInput } from '@bemoje/cli/ParsedInput'
import { parseOptions } from '@bemoje/cli/parseOptions'
import { searchOptions } from './searchOptions'

/** The globs and the options that the words of a command line of a search give. */
export function givenOptions(...words: string[]): ParsedInput {
  return parseOptions(words, searchOptions())
}
