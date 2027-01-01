import type { GivenOption } from '@bemoje/cli/GivenOption'
import { readOptions } from '@bemoje/cli/readOptions'
import { searchOptions } from './searchOptions'

/** The options that the words of a command line of a search give. */
export function givenOptions(...words: string[]): GivenOption[] {
  return readOptions(words, searchOptions()).given
}
