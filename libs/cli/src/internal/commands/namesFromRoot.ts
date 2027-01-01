import type { ICommand } from '../../types/ICommand'
import { commandsFromRoot } from './commandsFromRoot'

/** The names of the commands from the root down to the command, as they are written to call it */
export function namesFromRoot(cmd: ICommand): string[] {
  return commandsFromRoot(cmd).map(({ name }) => {
    return name
  })
}
