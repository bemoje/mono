import type { AnyCommand } from './AnyCommand'
import { commandsWithin } from './commandsWithin'

/** Lists the names of the plugins that were added to a command and to every command below it. */
export function apiNamesWithin(cmd: AnyCommand): string[] {
  return commandsWithin(cmd).flatMap(({ plugins }) => {
    return Object.keys(plugins)
  })
}
