import type { ConfigMistake } from '../../types/ConfigMistake'
import type { ConfigState } from '../file/ConfigState'
import type { ICommand } from '@bemoje/cli/ICommand'
import { commandKeyOf } from './commandKeyOf'
import { declaresConfigurableOption } from '../defaults/declaresConfigurableOption'
import { defaultsKeyOf } from '../../defaultsKeyOf'
import { getCommandAndAncestors } from '@bemoje/cli/getCommandAndAncestors'
import { isOfPresetsOrNoCommand } from './isOfPresetsOrNoCommand'
import type { config } from '../../config'

type Line = ReturnType<typeof getCommandAndAncestors<ICommand>>

/**
 * Whether a `mistake` in the config stops a command. Without a `mistake`, it says whether a config that cannot be read
 * stops the command.
 *
 * A mistake in the section of a command stops that command. It also stops the commands below it that declare a
 * configurable option, because they inherit the options and the presets. A mistake that belongs to no command stops
 * every command that declares a configurable option.
 *
 * The command that lists presets, and the commands below it, are stopped by a mistake in the presets or of no command.
 * The command `config` is never stopped.
 */
export function isStoppedBy(cmd: ICommand, mistake: ConfigMistake | undefined, state: ConfigState): boolean {
  const line = getCommandAndAncestors(cmd)
  return line.includes(state.command)
    ? false
    : isStoppedBySection(line, mistake, state) || isStoppedAsPresetsCommand(line, mistake, state)
}

// whether the mistake is in the section of the command, or in a section that
// the command inherits from
function isStoppedBySection(
  [cmd, ...commandsAbove]: Line,
  mistake: ConfigMistake | undefined,
  state: ConfigState
): boolean {
  const key = mistake && commandKeyOf(mistake, state)
  // a command that declares no configurable option runs with the defaults that
  // are left
  return (
    key === defaultsKeyOf(cmd) ||
    (declaresConfigurableOption(cmd, state) &&
      (key === undefined || commandsAbove.map(defaultsKeyOf).includes(key)))
  )
}

// the commands for presets read the presets of every command
function isStoppedAsPresetsCommand(line: Line, mistake: ConfigMistake | undefined, state: ConfigState): boolean {
  const { presets } = state
  return !!presets && line.includes(presets.command) && (!mistake || isOfPresetsOrNoCommand(mistake, state))
}
