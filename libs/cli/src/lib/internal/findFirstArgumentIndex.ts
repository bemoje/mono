import type { ICommand } from '../../types/ICommand'
import { getCommandOptions } from '../../getCommandOptions'
import { readWords } from './readWords'

/**
 * Index in argv of the first word that is neither an option of the command nor the value of one. -1 when there is no
 * such word before `--`, or when it comes after a variadic option, which takes the words up to the next option.
 */
export function findFirstArgumentIndex(cmd: ICommand, argv: readonly string[]): number {
  for (const { index, option } of readWords(argv, getCommandOptions(cmd))) {
    if (!option) {
      return index
    }
    if (option.awaitsValue?.variadic) {
      return -1
    }
  }
  return -1
}
