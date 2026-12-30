import { CommandLineError } from '@bemoje/cli/CommandLineError'
import type { SearchOptions } from '../search/SearchOptions'
import { assertNoRegexMadePath } from '../search/assertNoRegexMadePath'
import { createSearchCommand } from '../search/createSearchCommand'
import { isEqual } from 'es-toolkit/predicate/isEqual'
import { optionWordsOf } from '../search/prompt/optionWordsOf'
import { parseSearchInput } from '../search/prompt/parseSearchInput'
import { writePreset } from './writePreset'

/**
 * Saves the words of a command line of `bfind files` as the preset of the name: as they are, unless a preset reads
 * them otherwise than the command line does, as `-tfoo`. Then each option is written as a word of its own. Throws for
 * what the command line would refuse.
 */
export function setPreset(name: string, words: string[]): void {
  const command = createSearchCommand()
  const { opts, errors } = command.parseArgv(words)
  if (errors) {
    throw new CommandLineError(errors)
  }
  // The cast holds: the options are those the type is made of
  const read = opts as SearchOptions
  assertNoRegexMadePath(read)
  const written = optionWordsOf(command.options, read)
  const isReadTheSame = isEqual(
    parseSearchInput(command.options, words),
    parseSearchInput(command.options, written)
  )
  writePreset(name, isReadTheSame ? words : written)
}
