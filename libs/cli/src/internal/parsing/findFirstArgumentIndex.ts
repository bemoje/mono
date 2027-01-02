import type { ICommand } from '../../types/ICommand'
import { getCommandOptions } from '../../getCommandOptions'
import { isOptionLike } from './isOptionLike'
import { tokenize } from './tokenize'

/**
 * Index in argv of the first word that is neither an option of the command nor the value of one, nor among the words
 * that an option that takes values takes. -1 when there is no such word before `--`.
 */
export function findFirstArgumentIndex(cmd: ICommand, argv: readonly string[]): number {
  for (const token of tokenize(argv, getCommandOptions(cmd))) {
    if ('isEndOfOptions' in token) {
      return -1
    }
    // also a negative number that no option took
    if (!isOptionLike(argv[token.index])) {
      return token.index
    }
  }
  return -1
}
