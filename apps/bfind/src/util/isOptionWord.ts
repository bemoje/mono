import type { Option } from '@bemoje/cli/Option'

/** Whether a word is the option, as a word of its own: `--long` or `-s`. */
export function isOptionWord(word: string, option: Option): boolean {
  return word === `--${option.long}` || (option.short !== undefined && word === `-${option.short}`)
}
