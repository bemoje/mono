import type { Option } from '../../types/Option'
import { isOptionLike } from './isOptionLike'
import { isOptionValue } from './isOptionValue'

/** What a word that reads as an option says to a command: `--name`, `--name=value`, `--no-name`, `-s`, `-abc`. */
type OptionWord = {
  /** whether every option it names is one of the command's */
  isKnown: boolean
  /** the option it names last that takes a value and has none in the word: the next word is its value, if it is one */
  awaitsValue?: Option
}

/** A word of a command line and its place in it; `option` when it reads as an option. */
type Word = { index: number; option?: OptionWord }

/**
 * Reads the words of a command line up to the `--` that ends the options, each with what it says as an option. The
 * value of an option that takes one is skipped, as the parser takes it.
 */
export function* readWords(argv: readonly string[], options: Option[]): Generator<Word> {
  for (let index = 0; index < argv.length && argv[index] !== '--'; index++) {
    if (!isOptionLike(argv[index])) {
      yield { index }
      continue
    }
    const option = readOptionWord(argv[index], options)
    yield { index, option }
    if (option.awaitsValue && isOptionValue(argv[index + 1])) {
      index++
    }
  }
}

function readOptionWord(word: string, options: Option[]): OptionWord {
  return word.startsWith('--') ? readLong(word.slice(2), options) : readShorts(word.slice(1), options)
}

/** `name`, `name=value` or `no-name`: by the long name of the option or its camelCased one */
function readLong(written: string, options: Option[]): OptionWord {
  const [name, value] = written.split(/=(.*)/s)
  const option = options.find((o) => {
    return o.long === name || o.name === name
  })
  const isNegated = options.some((o) => {
    return o.type === 'boolean' && (`no-${o.long}` === name || `no-${o.name}` === name)
  })
  const awaitsValue = option?.type === 'string' && value === undefined ? option : undefined
  return { isKnown: !!option || isNegated, awaitsValue }
}

/** Short flags given together: the first that takes a value takes the rest of the word, or else the next word */
function readShorts(letters: string, options: Option[]): OptionWord {
  let isKnown = true
  for (let at = 0; at < letters.length; at++) {
    const option = options.find((o) => {
      return o.short === letters[at]
    })
    if (option?.type === 'string') {
      const isLast = at === letters.length - 1
      return { isKnown, awaitsValue: isLast ? option : undefined }
    }
    isKnown &&= !!option
  }
  return { isKnown }
}
