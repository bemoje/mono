import type { ParsedInput } from '@bemoje/cli/ParsedInput'
import { readOptions } from '@bemoje/cli/readOptions'
import { searchOptions } from './searchOptions'

/** The globs and the options that the words of a command line of a search give. */
export function givenOptions(...words: string[]): ParsedInput {
  return readOptions(words, searchOptions())
}
