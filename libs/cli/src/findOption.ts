import type { ICommand } from './types/ICommand'
import type { Option } from './types/Option'
import { getCommandOptions } from './getCommandOptions'

/**
 * Finds option by name, short name or long name, among the options that apply to the command: its own and those it
 * inherits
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
