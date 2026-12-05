import type { ICommand } from './types/ICommand'
import type { Option } from './types/Option'
import { getCommandOptions } from './getCommandOptions'

/**
 * Finds option by name, short name or long name, among the options that apply to the command: its own and those it
 * inherits
 */
export function findOption<C extends ICommand>(cmd: C, nameOrShortOrLong: string): Option | undefined {
  const options = getCommandOptions(cmd)
  return nameOrShortOrLong.startsWith('--')
    ? options.find((o) => o.long === nameOrShortOrLong.slice(2))
    : nameOrShortOrLong.startsWith('-')
      ? options.find((o) => o.short === nameOrShortOrLong.slice(1))
      : options.find((o) => o.name === nameOrShortOrLong)
}
