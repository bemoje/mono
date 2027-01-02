import type { AnyCommand } from './AnyCommand'
import { pluginNamesWithin } from './pluginNamesWithin'

/**
 * Puts the object of a plugin on the command, under a name that neither it nor one above or below it has, and gives what
 * takes it off again.
 */
export function mountPlugin(cmd: AnyCommand, name: string, plugin: object): () => void {
  if (name in cmd.plugins || pluginNamesWithin(cmd).includes(name)) {
    throw new Error(
      `Cannot add the plugin "${name}" to "${cmd.name}": it, or a command above or below it, has one of that name.`
    )
  }
  // defined, not assigned, as a subcommand is
  Object.defineProperty(cmd.plugins, name, { value: plugin, enumerable: true, configurable: true })
  return () => {
    Reflect.deleteProperty(cmd.plugins, name)
  }
}
