import type { ICommand } from './types/ICommand'
import { getCommandOptions } from './getCommandOptions'
import { readWords } from './lib/internal/readWords'

/**
 * Returns the index in argv of the first word that reads as an option and is none of the command's (its own and those
 * it inherits, `getCommandOptions`): long (`--name`, `--name=value`, `--no-name` for a boolean one), short, or shorts
 * given together (`-pf`). The value of an option that takes one is skipped, as the parser takes it. -1 when there is no
 * such word before `--`.
 *
 * A caller can end the options there, with `--`, to hand what follows on to another program.
 *
 * @param cmd - The command the words are for.
 * @param argv - The words after the command's name.
 */
export function findUnknownOptionIndex(cmd: ICommand, argv: readonly string[]): number {
  for (const { index, option } of readWords(argv, getCommandOptions(cmd))) {
    if (option && !option.isKnown) {
      return index
    }
  }
  return -1
}
