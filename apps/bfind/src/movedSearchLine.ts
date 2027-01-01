import type { ICommand } from '@bemoje/cli/ICommand'
import { getCommandOptions } from '@bemoje/cli/getCommandOptions'
import { givenArgumentsOf } from '@bemoje/cli/givenArgumentsOf'
import { joinWords } from '@bemoje/cli-config/joinWords'
import { movedSearchGiven } from './movedSearchGiven'
import { readOptions } from '@bemoje/cli/readOptions'
import { splitWords } from '@bemoje/cli-config/splitWords'
import { toError } from '@bemoje/fn/toError'
import { writeOptionWords } from '@bemoje/cli/writeOptionWords'

// What an action was given to, which is a flag now: a word after it would be
// read as a literal
const ACTIONS: ReadonlySet<string> = new Set([
  'copyPaths',
  'copyCommand',
  'openInEditor',
  'openWithDefaultApp',
  'savePreset',
])

/**
 * The line of a preset of a search of before as that of now, which finds the same files. A line that needs no change,
 * and one that cannot be read, is as it is written, for the check of the config to tell of.
 */
export function movedSearchLine(
  line: string,
  { search, presetNames }: { search: ICommand; presetNames: readonly string[] }
): string {
  const written = wordsOf(line)
  if (!written) {
    return line
  }
  const words = withoutOldWords(written, presetNames)
  const rewritten = words.join('\n') === written.join('\n') ? line : joinWords(words)
  const { given, args, errors } = readOptions(words, getCommandOptions(search))
  if (errors.length) {
    return rewritten
  }
  const before = [...givenArgumentsOf(search, args), ...given]
  const moved = movedSearchGiven(before, { search, isKeptAsLiteral: true })
  const [was, is] = [before, moved].map((entries) => {
    return joinWords(writeOptionWords(entries, { longNames: true }))
  })
  return was === is ? rewritten : is
}

// None of a line that is no line of words, which is told as such where it is read
function wordsOf(line: string): string[] | undefined {
  if (/\p{Cc}/u.test(line)) {
    return undefined
  }
  try {
    return splitWords(line)
  } catch (error) {
    toError(error)
    return undefined
  }
}

// `+name` named a preset. An action after `-a` stays a line that cannot be read,
// which says what to write
function withoutOldWords(words: readonly string[], presetNames: readonly string[]): string[] {
  return words.flatMap((word, i) => {
    if (word.startsWith('+') && presetNames.includes(word.slice(1))) {
      return ['--presets', word.slice(1)]
    }
    return word === '-a' && ACTIONS.has(words[i + 1]) ? ['--action'] : [word]
  })
}
