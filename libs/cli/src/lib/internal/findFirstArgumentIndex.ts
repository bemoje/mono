import type { ICommand } from '../../types/ICommand'
import { getCommandOptions } from '../../getCommandOptions'
import { isOptionLike } from './isOptionLike'

/**
 * Index in argv of the first word that is neither an option of the command nor the value of one. -1 when there is no
 * such word before `--`, or when it comes after a variadic option, which takes the words up to the next option.
 */
export function findFirstArgumentIndex(cmd: ICommand, argv: readonly string[]): number {
  const options = getCommandOptions(cmd)
  const takesNext = (next: string | undefined) => (next === undefined || isOptionLike(next) ? 0 : 1)

  for (let i = 0; i < argv.length; i++) {
    const word = argv[i]
    if (word === '--') {
      return -1
    }
    if (!isOptionLike(word)) {
      return i
    }
    if (word.startsWith('--')) {
      const name = word.slice(2)
      const def = options.find((o) => o.long === name || o.name === name)
      if (def?.type === 'string') {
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
