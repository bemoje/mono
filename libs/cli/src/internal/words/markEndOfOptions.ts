import type { ICommand } from '../../types/ICommand'
import { findFirstArgumentIndex } from './findFirstArgumentIndex'
import { findUnknownOptionIndex } from '../../findUnknownOptionIndex'

/**
 * The words with `--` where the options end without one, when the command is set to end them there: at the first
 * option it does not know, or at its first argument
 */
export function markEndOfOptions(cmd: ICommand, words: readonly string[]): string[] {
  const ends = [
    cmd.unknownOptionsAsArguments ? findUnknownOptionIndex(cmd, words) : -1,
    cmd.firstArgumentEndsOptions ? findFirstArgumentIndex(cmd, words) : -1,
  ].filter((index) => {
    return index !== -1
  })
  if (!ends.length) {
    return [...words]
  }
  const end = Math.min(...ends)
  return [...words.slice(0, end), '--', ...words.slice(end)]
}
