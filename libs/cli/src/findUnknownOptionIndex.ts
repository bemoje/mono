import type { ICommand } from './types/ICommand'
import { getCommandOptions } from './getCommandOptions'
import { isOptionLike } from './lib/internal/isOptionLike'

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
  const options = getCommandOptions(cmd)
  const takesNext = (next: string | undefined) => (next === undefined || isOptionLike(next) ? 0 : 1)

  for (let i = 0; i < argv.length; i++) {
    const word = argv[i]
    if (word === '--') {
      return -1
    }
    if (!isOptionLike(word)) {
      continue
    }
    if (word.startsWith('--')) {
      const [name, value] = word.slice(2).split(/=(.*)/s)
      const def = options.find((o) => o.long === name || o.name === name)
      const isNegated = options.some(
        (o) => o.type === 'boolean' && (`no-${o.long}` === name || `no-${o.name}` === name)
      )
      if (!def && !isNegated) {
        return i
      }
      if (def?.type === 'string' && value === undefined) {
        i += takesNext(argv[i + 1])
      }
      continue
    }
    for (let j = 1; j < word.length; j++) {
      const def = options.find((o) => o.short === word[j])
      if (!def) {
        return i
      }
      if (def.type === 'string') {
        // the rest of the word is its value, or else the next word is
        i += j === word.length - 1 ? takesNext(argv[i + 1]) : 0
        break
      }
    }
  }
  return -1
}
