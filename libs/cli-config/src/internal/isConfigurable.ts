import type { Option } from '@bemoje/cli/Option'

/** Whether the config may set the default of the option: then a preset may hold it too. */
export function isConfigurable({ builtin, action, hideFromConfig }: Option): boolean {
  return !builtin && !action && !hideFromConfig
}
