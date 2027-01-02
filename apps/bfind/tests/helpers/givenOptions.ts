import type { GivenOption } from '@bemoje/cli/GivenOption'
import { givenArgumentsOf } from '@bemoje/cli/givenArgumentsOf'
import { readOptions } from '@bemoje/cli/readOptions'
import { commandWithSearchOptions } from './searchOptions'
import { searchOptions } from './searchOptions'

/** The bare words and the options that the words of a command line of a search give. */
export function givenOptions(...words: string[]): GivenOption[] {
  const { given, args } = readOptions(words, searchOptions())
  return [...givenArgumentsOf(commandWithSearchOptions(), args), ...given]
}
