import type { ConfigState } from '../file/ConfigState'
import type { ICommand } from '@bemoje/cli/ICommand'
import { declaresConfigurableOption } from '../defaults/declaresConfigurableOption'
import { getCommandAndAncestors } from '@bemoje/cli/getCommandAndAncestors'

/**
 * Whether the command takes presets: it declares a configurable option itself. Not the config command nor one below it,
 * which run with any config.
 */
export function acceptsPresets(cmd: ICommand, state: ConfigState): boolean {
  return (
    !!state.settings.presets &&
    !getCommandAndAncestors(cmd).includes(state.command) &&
    declaresConfigurableOption(cmd, state)
  )
}
