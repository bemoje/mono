import type { ICommand } from '../../types/ICommand'
import { commandsFromRoot } from './commandsFromRoot'

/** Lists the names of the commands from the root down to a command, as they are typed to call it. */
export function namesFromRoot(cmd: ICommand): string[] {
  return commandsFromRoot(cmd).map(({ name }) => {
    return name
  })
}
