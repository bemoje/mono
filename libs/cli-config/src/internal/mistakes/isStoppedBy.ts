import type { ConfigMistake } from '../../types/ConfigMistake'
import type { ConfigState } from '../file/ConfigState'
import type { ICommand } from '@bemoje/cli/ICommand'
import { commandKeyOf } from './commandKeyOf'
import { declaresConfigurableOption } from '../defaults/declaresConfigurableOption'
import { defaultsKeyOf } from '../../defaultsKeyOf'
import { getCommandAndAncestors } from '@bemoje/cli/getCommandAndAncestors'
import { isOfPresetsOrNoCommand } from './isOfPresetsOrNoCommand'

type Line = ReturnType<typeof getCommandAndAncestors<ICommand>>

/**
 * Whether the mistake stops the command, by what the command declares or reads. No mistake is that of a config that
 * cannot be read. None stops the config command or one below it.
 */
export function isStoppedBy(cmd: ICommand, mistake: ConfigMistake | undefined, state: ConfigState): boolean {
  const line = getCommandAndAncestors(cmd)
  return line.includes(state.command)
    ? false
    : isStoppedBySection(line, mistake, state) || isStoppedAsPresetsCommand(line, mistake, state)
}

// by what is in the part of a command, or in that of none
function isStoppedBySection(
  [cmd, ...commandsAbove]: Line,
  mistake: ConfigMistake | undefined,
  state: ConfigState
): boolean {
  const key = mistake && commandKeyOf(mistake, state)
  // one with options of its own inherits the options and presets of those above
  return (
    key === defaultsKeyOf(cmd) ||
    (declaresConfigurableOption(cmd, state) &&
      (key === undefined || commandsAbove.map(defaultsKeyOf).includes(key)))
  )
}

// it reads the presets of every command
function isStoppedAsPresetsCommand(line: Line, mistake: ConfigMistake | undefined, state: ConfigState): boolean {
  const { presets } = state
  return !!presets && line.includes(presets.command) && (!mistake || isOfPresetsOrNoCommand(mistake, state))
}
