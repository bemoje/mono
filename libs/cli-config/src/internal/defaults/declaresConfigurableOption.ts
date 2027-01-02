import type { ConfigState } from '../file/ConfigState'
import type { ICommand } from '@bemoje/cli/ICommand'
import { getOwnOptions } from '@bemoje/cli/getOwnOptions'
import { isConfigurable } from '@bemoje/cli/isConfigurable'

/** Whether the command declares a configurable option itself: `--presets` of the root does not count. */
export function declaresConfigurableOption(cmd: ICommand, { settings }: ConfigState): boolean {
  return getOwnOptions(cmd).some((option) => {
    return isConfigurable(option) && !(settings.presets && option.long === 'presets')
  })
}
