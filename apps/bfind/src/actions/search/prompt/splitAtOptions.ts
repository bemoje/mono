import type { Option } from '@bemoje/cli/Option'
import { isOptionWord } from '../../../util/isOptionWord'

const NEGATION = '--no-'

// `--text=one` and `-t=one`
const OPTION_WITH_VALUE = /^(--?[^=]+)=(.*)$/s

/** An option as it is typed, with the words up to the next one. Without an option: the words before the first. */
export type TypedOption = {
  option?: Option
  word: string
  /** the value in the word itself: of `--text=one` */
  ownValue?: string
  following: string[]
}

/**
 * The words split at each that is one of the options, as a word of its own (`-f`), with a value (`--text=one`), or one
 * that turns a flag off (`--no-relative`). The first has the words before any option.
 */
export function splitAtOptions(options: readonly Option[], words: readonly string[]): TypedOption[] {
  let last: TypedOption = { word: '', following: [] }
  const typed = [last]
  for (const word of words) {
    const next = readOptionWord(options, word)
    if (next) {
      last = next
      typed.push(last)
    } else {
      last.following.push(word)
    }
  }
  return typed
}

/** The option that a word types, without what follows it. Nothing for a word that types none. */
export function readOptionWord(options: readonly Option[], word: string): TypedOption | undefined {
  const typed = options.find((option) => {
    return isTyped(option, word)
  })
  if (typed) {
    return { option: typed, word, following: [] }
  }
  const [, flag = '', ownValue] = OPTION_WITH_VALUE.exec(word) ?? []
  const withValue = options.find((option) => {
    return option.type !== 'boolean' && isOptionWord(flag, option)
  })
  return withValue && { option: withValue, word, ownValue, following: [] }
}

/** Whether the word turns the flag off: `--no-relative`, or a short flag that does, as `-I`. */
export function isNegated({ option, word }: TypedOption): boolean {
  return option?.type === 'boolean'
    ? word.startsWith(NEGATION) || (!!option.negate && word === `-${option.short}`)
    : false
}

/**
 * The words that are no option nor the value of one, as the command line reads them: those before any option, after
 * a flag, and after the value of an option that takes one. All after an option that takes values are its values.
 */
export function positionalsOf(options: readonly Option[], words: readonly string[]): string[] {
  return splitAtOptions(options, words).flatMap((typed) => {
    return splitValues(typed).others
  })
}

/**
 * The values of an option, that in its own word first, and the words after it that are none: it has all for one that
 * takes values, the first for one that takes one.
 */
export function splitValues({ option, ownValue, following }: TypedOption): { values: string[]; others: string[] } {
  if (!option || option.type === 'boolean') {
    return { values: [], others: following }
  }
  const given = ownValue === undefined ? following : [ownValue, ...following]
  const count = option.variadic ? given.length : 1
  return { values: given.slice(0, count), others: given.slice(count) }
}

function isTyped(option: Option, word: string): boolean {
  return isOptionWord(word, option) || (option.type === 'boolean' && word === `${NEGATION}${option.long}`)
}
