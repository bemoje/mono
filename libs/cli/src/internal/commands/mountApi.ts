import type { AnyCommand } from './AnyCommand'
import { apiNamesWithin } from './apiNamesWithin'

/**
 * Puts the object that a plugin offers on a command, and returns the function that takes it off again.
 *
 * @throws When the command, or a command above or below it, already has a plugin of that `name`.
 */
export function mountApi(cmd: AnyCommand, name: string, api: object): () => void {
  if (name in cmd.plugins || apiNamesWithin(cmd).includes(name)) {
    throw new Error(
      `Cannot add the plugin "${name}" to "${cmd.name}": it, or a command above or below it, has one of that name.`
    )
  }
  // assigning `'__proto__'` would set the prototype, so the property is defined
  Object.defineProperty(cmd.plugins, name, { value: api, enumerable: true, configurable: true })
  return () => {
    Reflect.deleteProperty(cmd.plugins, name)
  }
}
