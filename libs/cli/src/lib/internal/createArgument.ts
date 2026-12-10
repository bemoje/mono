import type { Argument } from '../../types/Argument'
import type { ArgumentOptions } from '../../types/ArgumentOptions'
import type { ArgumentUsage } from '../../types/ArgumentUsage'

/** Create an argument descriptor from its usage (`<name>`, `[name]`, `<name...>` or `[name...]`) and options */
export function createArgument(usage: ArgumentUsage, options: ArgumentOptions = {}): Argument {
  if (!/^<(.*?)>$|^\[(.*?)]$/.test(usage)) {
    throw new Error(`Invalid argument format: ${usage}`)
  }
  const name = usage.slice(1, -1).replace(/\.{3}$/, '')
  const required = usage.startsWith('<')
  const variadic = usage.slice(0, -1).endsWith('...')
  const argument: Argument = { usage, name, required, variadic, ...options }
  // A variadic argument that is not given is no values
  return variadic && !argument.defaultValue ? { ...argument, defaultValue: [] } : argument
}
