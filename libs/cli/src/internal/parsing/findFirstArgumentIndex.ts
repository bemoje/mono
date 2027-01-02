import type { ICommand } from '../../types/ICommand'
import { getCommandOptions } from '../../getCommandOptions'
import { isOptionLike } from './isOptionLike'
import { tokenize } from './tokenize'

/**
 * Finds where the first argument in `argv` is, or -1 when there is none before `--`. The options before it and their
 * values are skipped.
 */
export function findFirstArgumentIndex(cmd: ICommand, argv: readonly string[]): number {
  for (const token of tokenize(argv, getCommandOptions(cmd))) {
    if ('isEndOfOptions' in token) {
      return -1
    }
    // a negative number that is no value of an option is an argument too
    if (!isOptionLike(argv[token.index])) {
      return token.index
    }
  }
  return -1
}
