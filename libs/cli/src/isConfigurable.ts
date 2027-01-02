import type { Option } from './types/Option'
import type { isConfigurableOn } from './isConfigurableOn'

/**
 * Whether an option can be set in a config file, by an environment variable or in a preset, and not only be typed. A
 * built-in option, an option with an action and an option that is hidden from the config cannot.
 *
 * It looks at the option alone. For an environment variable, the command that declares the option counts too: use
 * {@link isConfigurableOn}.
 */
export function isConfigurable({ name, builtin, action, hideFromConfig }: Option): boolean {
  // every object has a property of such a name, which would look like a value
  const isOfEveryObject = name in Object.prototype
  return !builtin && !action && !hideFromConfig && !isOfEveryObject
}
