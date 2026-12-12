import type { Option } from '@bemoje/cli/Option'
import { isOptionWord } from '../../../util/isOptionWord'

/**
 * Writes the implicit value of an option after it where it is given without a value (`-c` becomes `-c .`), so that a
 * word typed after it in the prompt is not read as its value.
 */
export function writeImplicitValues(words: string[], options: Option[]): string[] {
  const optionOf = (word: string) => {
    return options.find((option) => {
      return isOptionWord(word, option)
    })
  }
  return words.flatMap((word, i) => {
    const implicitValue = optionOf(word)?.implicitValue
    const hasValue = i < words.length - 1 && !optionOf(words[i + 1])
    return implicitValue === undefined || hasValue ? [word] : [word, implicitValue]
  })
}
