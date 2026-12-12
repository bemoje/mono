import type { Option } from '@bemoje/cli/Option'
import { isOptionWord } from '../../../util/isOptionWord'

const NEGATION = '--no-'

/** An option as it is typed, with the words up to the next one. Without an option: the words before the first. */
export type TypedOption = { option?: Option; word: string; following: string[] }

/** Words split into those that are no option nor the value of one (`positionals`), and the others, in their order. */
export type SplitWords = { positionals: string[]; rest: string[] }

/**
 * The words split at each that is one of the options, as a word of its own (`-f`), or one that turns a flag off
 * (`--no-relative`). The first has the words before any option.
 */
export function splitAtOptions(options: Option[], words: string[]): TypedOption[] {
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

/** Whether the option is typed as it is or as a flag turned off: `--no-relative`. */
export function isNegated({ option, word }: TypedOption): boolean {
  return option?.type === 'boolean' && word.startsWith(NEGATION)
}

/**
 * The words that are no option nor the value of one, as the command line reads them: those before any option, after
 * a flag, and after the value of an option that takes one. All after an option that takes values are its values.
 */
export function splitPositionals(options: Option[], words: string[]): SplitWords {
  const split: SplitWords = { positionals: [], rest: [] }
  for (const typed of splitAtOptions(options, words)) {
    const values = valuesOf(typed)
    split.rest.push(...(typed.option ? [typed.word] : []), ...values)
    split.positionals.push(...typed.following.slice(values.length))
  }
  return split
}

/** The words after an option that are its values: all for one that takes values, the first for one that takes one. */
export function valuesOf({ option, following }: TypedOption): string[] {
  if (!option || option.type === 'boolean') {
    return []
  }
  return option.variadic ? following : following.slice(0, 1)
}

function isTyped(option: Option, word: string): boolean {
  return isOptionWord(word, option) || (option.type === 'boolean' && word === `${NEGATION}${option.long}`)
}
