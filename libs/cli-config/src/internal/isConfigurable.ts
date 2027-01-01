import type { Option } from '@bemoje/cli/Option'

/** Whether the config may set the default of the option: then a preset may hold it too. */
export function isConfigurable({ name, builtin, action, hideFromConfig }: Option): boolean {
  // the check of a config finds such a name in every object
  const isOfEveryObject = name in Object.prototype
  return !builtin && !action && !hideFromConfig && !isOfEveryObject
}
