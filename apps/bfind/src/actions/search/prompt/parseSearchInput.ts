import type { Option } from '@bemoje/cli/Option'
import type { SearchOptions } from '../SearchOptions'
import { isOptionWord } from '../../../util/isOptionWord'

/** The option that a word typed after no other is a value of. */
const PATH_TERMS = 'path' satisfies keyof SearchOptions

const NEGATION = '--no-'

/** An option as it is typed, with the words up to the next one. Without an option: the words before the first. */
type TypedOption = { option?: Option; word: string; following: string[] }

type OptionValue = string[] | string | boolean | undefined

/** A value read for the option of the name. A list is added to what the option has. */
type NamedValue = [name: string, value: OptionValue]

/**
 * Reads what is typed in the prompt of `bfind search` as its options. A word is an option only when it is one whole,
 * as ` -f `: `-fname` is a glob of the path. The words after an option that takes values are its values, up to the next
 * option; the word after one that takes a single value (`-c`) is that value, and without one it has its implicit
 * value. Any other word is a glob of `--path`. So `src index.ts -f someMethod` is `-p src index.ts -f someMethod`.
 */
export function parseSearchInput(options: Option[], words: string[]): SearchOptions {
  const values: Record<string, OptionValue> = {}
  for (const [name, value] of splitAtOptions(options, words).flatMap(readTyped)) {
    values[name] = Array.isArray(value) ? [...listOf(values[name]), ...value] : value
  }
  // The names are those of the options of the command, which SearchOptions has the types of
  return values as SearchOptions
}

function splitAtOptions(options: Option[], words: string[]): TypedOption[] {
  let last: TypedOption = { word: '', following: [] }
  const typed = [last]
  for (const word of words) {
    const option = options.find((candidate) => {
      return isTyped(candidate, word)
    })
    if (option) {
      last = { option, word, following: [] }
      typed.push(last)
    } else {
      last.following.push(word)
    }
  }
  return typed
}

function isTyped(option: Option, word: string): boolean {
  return isOptionWord(word, option) || (option.type === 'boolean' && word === `${NEGATION}${option.long}`)
}

function readTyped({ option, word, following }: TypedOption): NamedValue[] {
  if (!option) {
    return termsOf(PATH_TERMS, following)
  }
  if (option.type === 'boolean') {
    return [[option.name, !word.startsWith(NEGATION)], ...termsOf(PATH_TERMS, following)]
  }
  if (option.variadic) {
    return termsOf(option.name, following)
  }
  const [value = option.implicitValue, ...terms] = following
  return [[option.name, value], ...termsOf(PATH_TERMS, terms)]
}

/** The terms as read for the option of the name, when there are any. */
function termsOf(name: string, terms: string[]): NamedValue[] {
  return terms.length ? [[name, terms]] : []
}

function listOf(value: OptionValue): string[] {
  return Array.isArray(value) ? value : []
}
