import type { AnyCommand } from '../commands/AnyCommand'
import type { ICommand } from '../../types/ICommand'
import { findCommand } from '../../findCommand'
import { findSubcommandIndex } from './findSubcommandIndex'

/**
 * The subcommand that the words name, and the words without its name, which are for it. Undefined when they name none.
 * Which words are options and their values is read by the options of `parsedAs`.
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
