import type { ConfigState } from '../file/ConfigState'
import type { ICommand } from '@bemoje/cli/ICommand'
import { declaresConfigurableOption } from '../defaults/declaresConfigurableOption'
import { getCommandAndAncestors } from '@bemoje/cli/getCommandAndAncestors'
import type { config } from '../../config'

/**
 * Whether a command takes presets. It does when the app has presets and the command declares a configurable option
 * itself. The command `config` and the commands below it do not take presets, because they run with any config.
 */
export function acceptsPresets(cmd: ICommand, state: ConfigState): boolean {
  return (
    !!state.settings.presets &&
    !getCommandAndAncestors(cmd).includes(state.command) &&
    declaresConfigurableOption(cmd, state)
  )
}
