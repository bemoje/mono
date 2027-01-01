import type { ICommand } from '@bemoje/cli/ICommand'
import { getCommandAndAncestors } from '@bemoje/cli/getCommandAndAncestors'

/** What names a command among the defaults of a config: the names from the root, never an alias, as `'app index'`. */
export function defaultsKeyOf(cmd: ICommand): string {
  return getCommandAndAncestors(cmd)
    .map(({ name }) => {
      return name
    })
    .reverse()
    .join(' ')
}
