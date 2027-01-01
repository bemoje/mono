import type { Option } from './types/Option'

/**
 * Whether the option may be set for good, as by a config or an environment variable: then a preset may hold it too.
 * Not one that is built in, has an action or is hidden from the config.
 */
export function isConfigurable({ name, builtin, action, hideFromConfig }: Option): boolean {
  // the check of a config finds such a name in every object
  const isOfEveryObject = name in Object.prototype
  return !builtin && !action && !hideFromConfig && !isOfEveryObject
}
