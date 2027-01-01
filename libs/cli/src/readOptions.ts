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
  const read: Read = { given: [], unroutedArguments: [], errors: [] }
  for (const item of readGivenWords(words, options, settings)) {
    addTo(read, item)
  }
  return read
}

function addTo({ given, unroutedArguments, errors }: Read, item: ReadWord): void {
  if ('word' in item) {
    unroutedArguments.push(item.word)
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

function choiceError({ option, values }: GivenOption): string | undefined {
  if (!values.length) {
    return undefined
  }
  const problem = choiceProblem(option.variadic ? values : values[0], option.choices)
  return problem ? `Invalid option value ${option.flags}: ${problem}` : undefined
}
