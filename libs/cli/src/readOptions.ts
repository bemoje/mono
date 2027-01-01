import type { GivenOption } from './types/GivenOption'
import type { Option } from './types/Option'
import type { ReadWord } from './internal/words/ReadWord'
import { choiceProblem } from './internal/values/choiceProblem'
import { readGivenWords } from './internal/words/readGivenWords'

type Read = {
  /** the options in the order of the words, without those that are wrong */
  given: GivenOption[]
  /** the arguments that are no option nor the value of one, when they are routed to no option */
  unroutedArguments: string[]
  /** what is wrong, in the order of the words, each with the option at fault as it was named */
  errors: { word: string; message: string }[]
}

/**
 * Reads words as the command line reads them: the options given, in their order, and what is wrong with them. A
 * required option that is not given is no error. An argument that is no option nor the value of one is a value of the
 * option that arguments are routed to. To read several lines in a row, read each on its own and join the lists.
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
  return {
    given: read.flatMap((item) => {
      return 'given' in item ? [item.given] : []
    }),
    unroutedArguments: read.flatMap((item) => {
      return 'word' in item ? [item.word] : []
    }),
    errors: read.flatMap(errorsOf),
  }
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

function choiceError({ option, values }: GivenOption): string | undefined {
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
