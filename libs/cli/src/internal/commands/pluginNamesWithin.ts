import type { AnyCommand } from './AnyCommand'
import { commandsWithin } from './commandsWithin'

/** The names of the plugins of the command and of every command below it. */
export function pluginNamesWithin(cmd: AnyCommand): string[] {
  return commandsWithin(cmd).flatMap(({ plugins }) => {
    return Object.keys(plugins)
  })
}
