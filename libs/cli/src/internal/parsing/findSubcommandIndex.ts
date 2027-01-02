import type { ICommand } from '../../types/ICommand'
import { findCommand } from '../../findCommand'
import { findFirstArgumentIndex } from './findFirstArgumentIndex'

/**
 * Finds where the name of a subcommand is in `argv`, or -1 when the first argument names no subcommand.
 *
 * Options may come before the name, because the subcommand inherits them. The options of `parsedAs` tell which items
 * are options and which are their values.
 */
export function findSubcommandIndex(cmd: ICommand, argv: readonly string[], parsedAs: ICommand = cmd): number {
  const index = findFirstArgumentIndex(parsedAs, argv)
  return index !== -1 && findCommand(cmd, argv[index]) ? index : -1
}
