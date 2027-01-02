import type { ICommand } from '@bemoje/cli/ICommand'
import type { Option } from '@bemoje/cli/Option'
import { getCommandAndAncestors } from '@bemoje/cli/getCommandAndAncestors'
import { getCommandOptions } from '@bemoje/cli/getCommandOptions'
import { presetsOptionOf } from './presetsOptionOf'
import { isConfigurable } from '@bemoje/cli/isConfigurable'

/**
 * Lists the options that a preset can have when it is used on a command: the configurable options of the command, and
 * `--presets`.
 *
 * An option that is hidden from the config on the command itself, but not on a command above, is in the list too. A
 * preset from above may hold it, and the error can then say that it is hidden here.
 */
export function presetOptionsOf(cmd: ICommand): Option[] {
  const configurable = new Set(
    getCommandAndAncestors(cmd).flatMap((command) => {
      return getCommandOptions(command)
        .filter(isConfigurable)
        .map(({ long }) => {
          return long
        })
    })
  )
  const others = getCommandOptions(cmd).filter(({ long }) => {
    return long !== 'presets' && configurable.has(long)
  })
  return [...others, presetsOptionOf(cmd)]
}
