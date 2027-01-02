import type { ConfigState } from '../file/ConfigState'
import type { ICommand } from '@bemoje/cli/ICommand'
import { getDeclaredOptions } from '@bemoje/cli/getDeclaredOptions'
import { isConfigurable } from '@bemoje/cli/isConfigurable'

/** Whether the command declares a configurable option itself: `--presets`, which it has by that, does not count. */
export function declaresConfigurableOption(cmd: ICommand, { settings }: ConfigState): boolean {
  return getDeclaredOptions(cmd).some((option) => {
    return isConfigurable(option) && !(settings.presets && option.long === 'presets')
  })
}
