import type { AnyCommand } from './AnyCommand'
import { apiNamesWithin } from './apiNamesWithin'

/**
 * Puts the object of a plugin on the command, under a name that neither it nor one above or below it has, and gives what
 * takes it off again.
 */
export function mountApi(cmd: AnyCommand, name: string, api: object): () => void {
  if (name in cmd.plugins || apiNamesWithin(cmd).includes(name)) {
    throw new Error(
      `Cannot add the plugin "${name}" to "${cmd.name}": it, or a command above or below it, has one of that name.`
    )
  }
  // defined, not assigned, as a subcommand is
  Object.defineProperty(cmd.plugins, name, { value: api, enumerable: true, configurable: true })
  return () => {
    Reflect.deleteProperty(cmd.plugins, name)
  }
}
