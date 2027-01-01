import type { Command } from '@bemoje/cli/Command'
import type { ICommand } from '@bemoje/cli/ICommand'
import type { KeptPresets } from './KeptPresets'
import { linesIfReadable } from './linesIfReadable'
import { memoize } from 'es-toolkit/function/memoize'
import { presetsPluginOf } from './presetsPluginOf'

/** Has the help say the presets that a command has as the choices of its `--presets`. */
export function showPresetNames(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  cli: Command<any, any, any, any>,
  kept: KeptPresets
): void {
  const namesOf = memoize((cmd: ICommand) => {
    return Object.keys(linesIfReadable(presetsPluginOf(kept, cmd)) ?? {})
  })
  cli.extendHelp((help) => {
    const asShown = help.optionAsShown.bind(help)
    help.optionAsShown = (option) => {
      const shown = asShown(option)
      const names = option.long === 'presets' ? namesOf(help.takingCommand()) : []
      return names.length ? { ...shown, choices: names } : shown
    }
  })
}
