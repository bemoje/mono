import type { ICommand } from '../../types/ICommand'
import { findFirstArgumentIndex } from './findFirstArgumentIndex'
import { findUnknownOptionIndex } from '../../findUnknownOptionIndex'

/**
 * Puts a `--` into `argv` where the command is set to end its options: before the first option that it does not know,
 * or before its first argument. Otherwise it gives a copy of `argv`.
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
