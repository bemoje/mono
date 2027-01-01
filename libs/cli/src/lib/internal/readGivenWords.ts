import type { GivenOption } from '../../types/GivenOption'
import type { Option } from '../../types/Option'
import type { ReadWord } from './ReadWord'
import { numberProblem } from './numberProblem'
import { readWords } from './readWords'
import { toError } from '@bemoje/fn/toError'

type Given = Extract<ReadWord, { given: GivenOption }>

/**
 * Reads the words as the options of a command: a word that is no option nor the value of one is a value of the option
 * that takes bare words, where it stands, when there is such an option. Each value is the one that the option keeps.
 */
export function readGivenWords(
  words: readonly string[],
  options: readonly Option[],
  settings?: { wholeWords?: boolean }
): ReadWord[] {
  const read = readWords(words, options, settings)
  const taker = options.find((option) => {
    return option.takesBareWords && option.variadic
  })
  // last, when each list has all its words
  return (taker ? withBareWordsOf(taker, read) : read).map(withKeptValues)
}

// bare words that follow each other are the values of one entry
function withBareWordsOf(taker: Option, read: readonly ReadWord[]): ReadWord[] {
  let open: GivenOption | undefined
  return read.flatMap((item): ReadWord[] => {
    if (!('word' in item)) {
      open = undefined
      return [item]
    }
    if (open) {
      open.values.push(item.word)
      return []
    }
    open = { option: taker, rawName: `--${taker.long}`, isNegated: false, values: [item.word] }
    return [{ index: item.index, given: open }]
  })
}

// an option is wrongly given when a value of it is no number where it has to
// be, or cannot be normalized
function withKeptValues(item: ReadWord): ReadWord {
  if (!('given' in item)) {
    return item
  }
  return item.given.option.type === 'number' ? checkedAsNumbers(item) : normalized(item)
}

// the words are kept as they are written
function checkedAsNumbers(item: Given): ReadWord {
  const { option, values } = item.given
  const [message] = values.flatMap((value) => {
    return numberProblem(value) ?? []
  })
  return message ? wrong(item, `Invalid option value ${option.flags}: ${message}`) : item
}

function normalized(item: Given): ReadWord {
  const { option, values } = item.given
  if (!option.normalizeValue) {
    return item
  }
  const kept: string[] = []
  for (const value of values) {
    try {
      kept.push(option.normalizeValue(value))
    } catch (error) {
      return wrong(item, `Invalid option value ${option.flags}: Got \`${value}\`. ${toError(error).message}`)
    }
  }
  return { index: item.index, given: { ...item.given, values: kept } }
}

function wrong({ index, given: { option, rawName } }: Given, message: string): ReadWord {
  return { index, problem: { rawName, message, optionName: option.name } }
}
