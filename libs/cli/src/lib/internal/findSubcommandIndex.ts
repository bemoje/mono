import type { ICommand } from '../../types/ICommand'
import { findCommand } from '../../findCommand'
import { getCommandOptions } from '../../getCommandOptions'
import { isOptionLike } from './isOptionLike'

/**
 * Index in argv of the subcommand named by the first word that is neither an option nor an option's value, so that
 * options of the parent (which the subcommand inherits) may come before the subcommand's name. -1 when that word names
 * no subcommand, or when there is no such word before `--`.
 */
export function findSubcommandIndex(cmd: ICommand, argv: string[]): number {
  const options = getCommandOptions(cmd)
  const takesNext = (next: string | undefined) => (next === undefined || isOptionLike(next) ? 0 : 1)

  for (let i = 0; i < argv.length; i++) {
    const word = argv[i]
    if (word === '--') {
      return -1
    }
    if (!isOptionLike(word)) {
      return findCommand(cmd, word) ? i : -1
    }
    if (word.startsWith('--')) {
      const name = word.slice(2)
      const def = options.find((o) => o.long === name || o.name === name)
      if (def?.type === 'string') {
        // a variadic option takes the words up to the next option, so no subcommand name can follow it
        if (def.variadic) {
          return -1
        }
        i += takesNext(argv[i + 1])
      }
      continue
    }
    for (let j = 1; j < word.length; j++) {
      const def = options.find((o) => o.short === word[j])
      if (def?.type === 'string') {
        if (j === word.length - 1) {
          if (def.variadic) {
            return -1
          }
          i += takesNext(argv[i + 1])
        }
        break
      }
    }
  }
  return -1
}
