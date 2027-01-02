import type { Command } from '@bemoje/cli/Command'
import type { ICommand } from '@bemoje/cli/ICommand'
import type { PresetStore } from './PresetStore'
import { linesIfReadable } from './linesIfReadable'
import { memoize } from 'es-toolkit/function/memoize'
import { presetsOnCommand } from './presetsOnCommand'

/**
 * Lets the help of each command show the names of its presets as the choices of `--presets`. Tab completion offers the
 * same names.
 */
export function showPresetNames(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  cli: Command<any, any, any, any>,
  presetStore: PresetStore
): void {
  const namesOf = memoize((cmd: ICommand) => {
    return Object.keys(linesIfReadable(presetsOnCommand(presetStore, cmd)) ?? {})
  })
  cli.extendHelp((help) => {
    const asShown = help.optionAsShown.bind(help)
    help.optionAsShown = (option) => {
      const shown = asShown(option)
      const names = option.long === 'presets' ? namesOf(help.effectiveCommand()) : []
      return names.length ? { ...shown, choices: names } : shown
    }
  })
}
