import type { ICommand } from '@bemoje/cli/ICommand'
import { getCommandAndAncestors } from '@bemoje/cli/getCommandAndAncestors'

/**
 * Get the key that a command has in a config file: its name after the names of the commands above it, such as
 * `'app search'`. The file has the defaults and the presets of the command under this key.
 *
 * Use it in an app that looks up a command in the config itself, such as to check its defaults. The names are never
 * aliases.
 */
export function defaultsKeyOf(cmd: ICommand): string {
  return getCommandAndAncestors(cmd)
    .map(({ name }) => {
      return name
    })
    .reverse()
    .join(' ')
}
