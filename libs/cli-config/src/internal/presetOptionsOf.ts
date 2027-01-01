import type { ICommand } from '@bemoje/cli/ICommand'
import type { Option } from '@bemoje/cli/Option'
import { isConfigurable } from '@bemoje/cli/isConfigurable'

/** Those that a preset may hold: the configurable options of the command that took presets, `--presets` among them. */
export function presetOptionsOf(command: ICommand): Option[] {
  return command.options.filter(isConfigurable)
}
