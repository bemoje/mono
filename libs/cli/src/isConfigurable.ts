import type { Option } from './types/Option'
import type { getCommandOptions } from './getCommandOptions'
import type { isConfigurableOn } from './isConfigurableOn'

/**
 * Whether an option can be set in a config file or in a preset, and not only be typed. A built-in option, an option
 * with an action and an option that is hidden from the config cannot.
 *
 * Use it on the options that `getCommandOptions` gives, which have the overrides of the command. To know whether an
 * option can have an environment variable, use {@link isConfigurableOn}, which also looks at the command that declares
 * it.
 *
 * An option cannot be set there either when every JavaScript object has a property of its name, as with `--to-string`.
 */
export function isConfigurable({ name, builtin, action, hideFromConfig }: Option): boolean {
  // every object has a property of such a name, which would look like a value
  const isOfEveryObject = name in Object.prototype
  return !builtin && !action && !hideFromConfig && !isOfEveryObject
}
