import type { AnyCommand } from '../commands/AnyCommand'
import type { ICommand } from '../../types/ICommand'
import { findCommand } from '../../findCommand'
import { findSubcommandIndex } from './findSubcommandIndex'

/**
 * The subcommand that the words name, and the words without its name, which are for it. Undefined when they name none.
 * Which words are options and their values is read by the options of `reader`.
 */
export function findNamedSubcommand(
  cmd: ICommand,
  words: readonly string[],
  reader?: ICommand
): { sub: AnyCommand; words: string[] } | undefined {
  const index = findSubcommandIndex(cmd, words, reader)
  const sub = index === -1 ? undefined : findCommand<AnyCommand>(cmd, words[index])
  return sub && { sub, words: words.toSpliced(index, 1) }
}
