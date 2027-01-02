import type { ICommand } from '@bemoje/cli/ICommand'
import type { Option } from '@bemoje/cli/Option'
import { getCommandAndAncestors } from '@bemoje/cli/getCommandAndAncestors'
import { getCommandOptions } from '@bemoje/cli/getCommandOptions'
import { presetsOptionOf } from './presetsOptionOf'
import { isConfigurable } from '@bemoje/cli/isConfigurable'

/**
 * The options that the words of a preset are read by on the command: each that the command has and that is configurable
 * there or on a command above, so that one which the command hides is told as such, and `--presets`. None has arguments
 * routed to it, as a preset holds options and their values alone.
 */
export function presetOptionsOf(cmd: ICommand): Option[] {
  const configurable = new Set(
    getCommandAndAncestors(cmd).flatMap((holder) => {
      return getCommandOptions(holder)
        .filter(isConfigurable)
        .map(({ long }) => {
          return long
        })
    })
  )
  const others = getCommandOptions(cmd).filter(({ long }) => {
    return long !== 'presets' && configurable.has(long)
  })
  return [...others, presetsOptionOf(cmd)].map((option) => {
    return { ...option, routeArgumentsHere: false }
  })
}
