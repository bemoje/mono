import type { ICommand } from '@bemoje/cli/ICommand'
import { getCommandOptions } from '@bemoje/cli/getCommandOptions'
import { joinWords } from '@bemoje/cli-config/joinWords'
import { movedSearchGiven } from './movedSearchGiven'
import { readOptions } from '@bemoje/cli/readOptions'
import { splitWords } from '@bemoje/cli-config/splitWords'
import { toError } from '@bemoje/fn/toError'
import { writeOptionWords } from '@bemoje/cli/writeOptionWords'

// What an action was given to, which is a flag now: a word after it would be
// read as a glob
const ACTIONS: ReadonlySet<string> = new Set([
  'copyPaths',
  'copyCommand',
  'openInEditor',
  'openWithDefaultApp',
  'savePreset',
])

/**
 * The line of a preset of a search of before as that of now, which finds the same files. A line that needs no change,
 * and one that cannot be read, is as it is written, for the check of the config to tell of. Of the line of a default,
 * which holds options only, each value of `--filepath` is a glob and a word with no option stays one. A line with a
 * value that nothing written now finds the same by is as it is written too.
 */
export function movedSearchLine(
  line: string,
  {
    search,
    presetNames,
    isDefault = false,
  }: { search: ICommand; presetNames: readonly string[]; isDefault?: boolean }
): { line: string; unwritable: string[] } {
  const written = wordsOf(line)
  if (!written) {
    return { line, unwritable: [] }
  }
  const words = withoutOldWords(written, presetNames)
  const rewritten = words.join('\n') === written.join('\n') ? line : joinWords(words)
  const { options, args, errors } = readOptions(words, getCommandOptions(search))
  if (errors.length) {
    return { line: rewritten, unwritable: [] }
  }
  const { moved, unwritable } = movedSearchGiven(
    { options, args: isDefault ? [] : args },
    { search, isArgumentAllowed: !isDefault }
  )
  if (unwritable.length) {
    return { line, unwritable }
  }
  const [was, is] = [{ options, args }, isDefault ? { ...moved, args } : moved].map((input) => {
    return joinWords(writeOptionWords(input, { longNames: true }))
  })
  return { line: was === is ? rewritten : is, unwritable }
}

// None of what is no line of words, which is told as such where it is read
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

// `+name` named a preset, which is named last, as its list takes every word
// after it. An action after `-a` stays a line that cannot be read, which says
// what to write
function withoutOldWords(words: readonly string[], presetNames: readonly string[]): string[] {
  const isNaming = (word: string) => {
    return word.startsWith('+') && presetNames.includes(word.slice(1))
  }
  const named = words.filter(isNaming).map((word) => {
    return word.slice(1)
  })
  const others = words
    .filter((word) => {
      return !isNaming(word)
    })
    .map((word, i, kept) => {
      return word === '-a' && ACTIONS.has(kept[i + 1]) ? '--action' : word
    })
  return named.length ? [...others, '--presets', ...named] : others
}
