import type { GivenOption } from '../../types/GivenOption'
import type { Option } from '../../types/Option'
import type { ReadWord } from './ReadWord'
import { readWords } from './readWords'
import { toError } from '@bemoje/fn/toError'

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

// an option whose value cannot be normalized is wrongly given
function withKeptValues(item: ReadWord): ReadWord {
  if (!('given' in item) || !item.given.option.normalizeValue) {
    return item
  }
  const { option, rawName, values } = item.given
  const kept: string[] = []
  for (const value of values) {
    try {
      // there is one: asked above
      kept.push(option.normalizeValue!(value))
    } catch (error) {
      const message = `Invalid option value ${option.flags}: Got \`${value}\`. ${toError(error).message}`
      return { index: item.index, problem: { rawName, message, optionName: option.name } }
    }
  }
  return { index: item.index, given: { ...item.given, values: kept } }
}
