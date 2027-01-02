import type { Argument } from '../../types/Argument'
import type { ArgumentOptions } from './ArgumentOptions'
import type { ArgumentUsage } from './ArgumentUsage'

/**
 * Creates an argument from its `usage` (`<name>`, `[name]`, `<name...>` or `[name...]`) and the other settings in
 * `options`.
 *
 * @throws When the `usage` has none of these forms.
 */
export function createArgument(usage: ArgumentUsage, options: ArgumentOptions = {}): Argument {
  if (!/^<(.*?)>$|^\[(.*?)]$/.test(usage)) {
    throw new Error(`Invalid argument format: ${usage}`)
  }
  const name = usage.slice(1, -1).replace(/\.{3}$/, '')
  const required = usage.startsWith('<')
  const variadic = usage.slice(0, -1).endsWith('...')
  const argument: Argument = { usage, name, required, variadic, ...options }
  // a variadic argument that is not typed is an empty list
  return variadic && !argument.defaultValue ? { ...argument, defaultValue: [] } : argument
}
