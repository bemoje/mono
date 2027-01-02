import type { ConfigState } from '../file/ConfigState'
import type { ICommand } from '@bemoje/cli/ICommand'
import { getDeclaredOptions } from '@bemoje/cli/getDeclaredOptions'
import { isConfigurable } from '@bemoje/cli/isConfigurable'

/**
 * Whether a command declares a configurable option itself, and does not only inherit one. Such a command takes presets,
 * and a mistake in the config of a command above stops it.
 *
 * The option `--presets` does not count, because the plugin adds it to the commands that take presets.
 */
export function declaresConfigurableOption(cmd: ICommand, { settings }: ConfigState): boolean {
  return getDeclaredOptions(cmd).some((option) => {
    return isConfigurable(option) && !(settings.presets && option.long === 'presets')
  })
}
