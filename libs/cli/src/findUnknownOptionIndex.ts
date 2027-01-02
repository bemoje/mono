import type { ICommand } from './types/ICommand'
import { getCommandOptions } from './getCommandOptions'
import { isOptionLike } from './internal/parsing/isOptionLike'
import { tokenize } from './internal/parsing/tokenize'

/**
 * Returns the index in argv of the first word that reads as an option and is none of the command's (its own and those
 * it inherits): long (`--name`, `--name=value`, `--no-name` for a flag), short, or shorts given together (`-pf`). The
 * value of an option that takes one is skipped, as the parser takes it. -1 when there is no such word before `--`.
 *
 * A caller can end the options there, with `--`, to hand what follows on to another program.
 */
export function findUnknownOptionIndex(
  /** the command the words are for */
  cmd: ICommand,
  /** the words after the command's name */
  argv: readonly string[]
): number {
  for (const token of tokenize(argv, getCommandOptions(cmd))) {
    if ('isEndOfOptions' in token) {
      return -1
    }
    // a negation of what cannot be turned off is no option of the command
    const isUnknown = 'unknown' in token || ('error' in token && !!token.error.isNoOption)
    if (isUnknown && isOptionLike(argv[token.index])) {
      return token.index
    }
  }
  return -1
}
