import type { Option } from './types/Option'
import type { ParsedInput } from './types/ParsedInput'
import type { ParsedOption } from './types/ParsedOption'
import type { ReadWord } from './internal/words/ReadWord'
import { choiceProblem } from './internal/values/choiceProblem'
import { inputOf } from './internal/words/inputOf'
import { readGivenWords } from './internal/words/readGivenWords'

type Read = ParsedInput & {
  /** what is wrong, in the order of the words, each with the option at fault as it was named */
  errors: { word: string; message: string }[]
}

/**
 * Reads words as the command line reads them: the options given, in their order and without those that are wrong, the
 * arguments, and what is wrong. A required option that is not given is no error. To read several lines in a row, read
 * each on its own and join the lists.
 */
export function readOptions(
  words: readonly string[],
  options: readonly Option[],
  settings: {
    /**
     * for text that is still being typed: an option is only a word of its own (`-t`, `--no-color`) or one with its
     * value (`--text=x`), and every other word (`-tname`, `--nosuch`, `--`) is a value or an argument, but for a long
     * name typed in another case (`--lineNumbers`), which is an unknown option
     */
    wholeWords?: boolean
  } = {}
): Read {
  const read = readGivenWords(words, options, settings).map(withCheckedChoices)
  return { ...inputOf(read), errors: read.flatMap(errorsOf) }
}

// an option is wrongly given too when its choices do not allow a value of it
function withCheckedChoices(item: ReadWord): ReadWord {
  if (!('given' in item)) {
    return item
  }
  const { option, rawName } = item.given
  const message = choiceError(item.given)
  return message ? { index: item.index, problem: { rawName, message, optionName: option.name } } : item
}

function choiceError({ option, values }: ParsedOption): string | undefined {
  if (!values.length) {
    return undefined
  }
  const problem = choiceProblem(option.variadic ? values : values[0], option.choices)
  return problem ? `Invalid option value ${option.flags}: ${problem}` : undefined
}

function errorsOf(item: ReadWord): Read['errors'] {
  const wrong = 'unknown' in item ? item.unknown : 'problem' in item ? item.problem : undefined
  return wrong ? [{ word: wrong.rawName, message: wrong.message }] : []
}
