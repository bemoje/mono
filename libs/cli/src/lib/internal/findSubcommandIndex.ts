import type { ICommand } from '../../types/ICommand'
import { findCommand } from '../../findCommand'
import { findFirstArgumentIndex } from './findFirstArgumentIndex'

/**
 * Index in argv of the subcommand named by the first word that is neither an option nor an option's value, so that
 * options of the parent (which the subcommand inherits) may come before the subcommand's name. -1 when that word names
 * no subcommand, or when there is no such word before `--`. Which words are options and their values is read by the
 * options of `reader`.
 */
export function findSubcommandIndex(cmd: ICommand, argv: readonly string[], reader: ICommand = cmd): number {
  const index = findFirstArgumentIndex(reader, argv)
  return index !== -1 && findCommand(cmd, argv[index]) ? index : -1
}
