import type { AnyCommand } from '../commands/AnyCommand'
import type { ICommand } from '../../types/ICommand'
import { findCommand } from '../../findCommand'
import { findSubcommandIndex } from './findSubcommandIndex'

/**
 * Finds the subcommand that `argv` names, and gives it together with the rest of `argv`, which is for the subcommand.
 * It is undefined when `argv` names none.
 *
 * The options of `parsedAs` tell which items are options and which are their values.
 */
export function findTypedSubcommand(
  cmd: ICommand,
  argv: readonly string[],
  parsedAs?: ICommand
): { sub: AnyCommand; argv: string[] } | undefined {
  const index = findSubcommandIndex(cmd, argv, parsedAs)
  const sub = index === -1 ? undefined : findCommand<AnyCommand>(cmd, argv[index])
  return sub && { sub, argv: argv.toSpliced(index, 1) }
}
