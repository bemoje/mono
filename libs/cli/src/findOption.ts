import type { ICommand } from './types/ICommand'
import type { Option } from './types/Option'
import { getCommandOptions } from './getCommandOptions'

/**
 * Find an option that a command has, declared or inherited, by its name or one of its flags: `'dryRun'`, `'--dry-run'`
 * or `'-d'`.
 */
export function findOption<C extends ICommand>(cmd: C, nameOrShortOrLong: string): Option | undefined {
  const options = getCommandOptions(cmd)
  if (nameOrShortOrLong.startsWith('--')) {
    return options.find((o) => {
      return o.long === nameOrShortOrLong.slice(2)
    })
  }
  if (nameOrShortOrLong.startsWith('-')) {
    return options.find((o) => {
      return o.short === nameOrShortOrLong.slice(1)
    })
  }
  return options.find((o) => {
    return o.name === nameOrShortOrLong
  })
}
