import type { GivenOption } from '../../types/GivenOption'
import type { Option } from '../../types/Option'
import type { ReadWord } from './ReadWord'
import { readWords } from './readWords'

/**
 * Reads the words as the options of a command: a word that is no option nor the value of one is a value of the option
 * that takes bare words, where it stands, when there is such an option.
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
  return taker ? withBareWordsOf(taker, read) : read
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
