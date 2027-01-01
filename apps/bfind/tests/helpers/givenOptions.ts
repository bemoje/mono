import type { GivenOption } from '@bemoje/cli/GivenOption'
import { createSearchCommand } from '../../src/actions/search/createSearchCommand'
import { readOptions } from '@bemoje/cli/readOptions'

/** The options that the words of a command line of a search give. */
export function givenOptions(...words: string[]): GivenOption[] {
  return readOptions(words, createSearchCommand().options).given
}
