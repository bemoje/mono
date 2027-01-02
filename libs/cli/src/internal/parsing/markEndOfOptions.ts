import type { ICommand } from '../../types/ICommand'
import { findFirstArgumentIndex } from './findFirstArgumentIndex'
import { findUnknownOptionIndex } from '../../findUnknownOptionIndex'

/**
 * The words with `--` where the options end without one, when the command is set to end them there: at the first
 * option it does not know, or at its first argument
 */
export function markEndOfOptions(cmd: ICommand, argv: readonly string[]): string[] {
  const ends = [
    cmd.unknownOptionsAsArguments ? findUnknownOptionIndex(cmd, argv) : -1,
    cmd.firstArgumentEndsOptions ? findFirstArgumentIndex(cmd, argv) : -1,
  ].filter((index) => {
    return index !== -1
  })
  if (!ends.length) {
    return [...argv]
  }
  const end = Math.min(...ends)
  return [...argv.slice(0, end), '--', ...argv.slice(end)]
}
