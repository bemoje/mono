import type { ICommand } from './types/ICommand'
import { getCommandOptions } from './getCommandOptions'
import { isOptionLike } from './internal/parsing/isOptionLike'
import { tokenize } from './internal/parsing/tokenize'

/**
 * Find where the first option in `argv` is that a command does not know, or -1 when there is none before `--`.
 *
 * Use it to hand the rest of a command line to another program: put a `--` at that index, and everything after it is an
 * argument.
 *
 * The command knows the options that it declares and inherits. The value of such an option is skipped. Short flags that
 * are typed together, as in `-pf`, are one item of `argv`.
 */
export function findUnknownOptionIndex(
  /** The command that `argv` is for. */
  cmd: ICommand,
  /** What was typed after the name of the command. */
  argv: readonly string[]
): number {
  for (const token of tokenize(argv, getCommandOptions(cmd))) {
    if ('isEndOfOptions' in token) {
      return -1
    }
    // turning off an option that cannot be turned off is unknown to the command
    // too
    const isUnknown = 'unknown' in token || ('error' in token && !!token.error.isNoOption)
    if (isUnknown && isOptionLike(argv[token.index])) {
      return token.index
    }
  }
  return -1
}
