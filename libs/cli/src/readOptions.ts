import type { GivenOption } from './types/GivenOption'
import type { Option } from './types/Option'
import type { ReadWord } from './lib/internal/ReadWord'
import { choiceProblem } from './lib/internal/choiceProblem'
import { readGivenWords } from './lib/internal/readGivenWords'

type Read = {
  /** the options in the order of the words, without those that are wrong */
  given: GivenOption[]
  /** the words that are no option nor the value of one, when no option takes them */
  bareWords: string[]
  /** what is wrong, in the order of the words, each with the option at fault as it was named */
  errors: { word: string; message: string }[]
}

/**
 * Reads words as the command line reads them: the options given, in their order, and what is wrong with them. A
 * required option that is not given is no error. A bare word is a value of the option that takes bare words.
 * To read several lines in a row, read each on its own and join the lists.
 */
export function readOptions(
  words: readonly string[],
  options: readonly Option[],
  settings: {
    /**
     * for text that is still being typed: an option is only a word of its own (`-t`, `--no-text`) or one with its
     * value (`--text=x`), and every other word (`-tname`, `--nosuch`, `--`) is a value or a bare word, but for a long
     * name typed in another case (`--lineNumbers`), which is an unknown option
     */
    wholeWords?: boolean
  } = {}
): Read {
  const read: Read = { given: [], bareWords: [], errors: [] }
  for (const item of readGivenWords(words, options, settings)) {
    addTo(read, item)
  }
  return read
}

function addTo({ given, bareWords, errors }: Read, item: ReadWord): void {
  if ('word' in item) {
    bareWords.push(item.word)
  } else if ('unknown' in item) {
    const { rawName, message } = item.unknown
    errors.push({ word: rawName, message })
  } else if ('problem' in item) {
    errors.push({ word: item.problem.rawName, message: item.problem.message })
  } else if ('given' in item) {
    const message = choiceError(item.given)
    if (message) {
      errors.push({ word: item.given.rawName, message })
    } else {
      given.push(item.given)
    }
  }
}

// what is taken out of a list need not be among the choices
function choiceError({ option, isNegated, values }: GivenOption): string | undefined {
  if (isNegated || !values.length) {
    return undefined
  }
  const problem = choiceProblem(option.variadic ? values : values[0], option.choices)
  return problem ? `Invalid option value ${option.flags}: ${problem}` : undefined
}
