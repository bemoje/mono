import type { Option } from '@bemoje/cli/Option'
import type { SearchOptions } from '../SearchOptions'

/**
 * The words that type the options of a search that were read, on the command line and in the prompt: none for an
 * option without values. A value that starts with a dash is in the word of its option (`--text=-x`), where it is taken
 * for no option.
 */
export function optionWordsOf(options: readonly Option[], values: SearchOptions): string[] {
  return Object.entries(values).flatMap(([name, value]) => {
    const option = options.find((candidate) => {
      return candidate.name === name
    })
    return option && value !== undefined ? wordsOf(option, value) : []
  })
}

function wordsOf(option: Option, value: readonly string[] | string | boolean): string[] {
  // the short flag of a negatable option turns it off
  const flag = option.short && !option.negate ? `-${option.short}` : `--${option.long}`
  if (typeof value === 'boolean') {
    return [value ? flag : `--no-${option.long}`]
  }
  return [value].flat().flatMap((word, i) => {
    if (word.startsWith('-')) {
      return [`--${option.long}=${word}`]
    }
    return i === 0 ? [flag, word] : [word]
  })
}
