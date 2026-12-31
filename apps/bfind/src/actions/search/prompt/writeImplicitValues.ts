import type { Option } from '@bemoje/cli/Option'
import { readOptionWord } from './splitAtOptions'

/**
 * Writes the implicit value of an option after it where it is given without a value (`-c` becomes `-c .`), so that a
 * word typed after it in the prompt is not read as its value.
 */
export function writeImplicitValues(words: readonly string[], options: readonly Option[]): string[] {
  return words.flatMap((word, i) => {
    const typed = readOptionWord(options, word)
    const implicitValue = typed?.option?.implicitValue
    const hasValue =
      typed?.ownValue !== undefined || (i < words.length - 1 && !readOptionWord(options, words[i + 1]))
    return implicitValue === undefined || hasValue ? [word] : [word, implicitValue]
  })
}
