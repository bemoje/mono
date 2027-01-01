import type { ConfigMistake } from '../../types/ConfigMistake'
import type { ICommand } from '@bemoje/cli/ICommand'
import type { ConfigState } from '../file/ConfigState'
import { commandKeyOf } from './commandKeyOf'
import { defaultsKeyOf } from '../../defaultsKeyOf'
import { getCommandAndAncestors } from '@bemoje/cli/getCommandAndAncestors'
import { getOwnOptions } from '@bemoje/cli/getOwnOptions'
import { isConfigurable } from '@bemoje/cli/isConfigurable'
import { isOfSettingOrNoCommand } from './isOfSettingOrNoCommand'

type Line = ReturnType<typeof getCommandAndAncestors<ICommand>>

/**
 * Whether the mistake stops the command, by what the command declares or reads. No mistake is that of a config that
 * cannot be read. None stops the config command or one below it.
 */
export function isStoppedBy(cmd: ICommand, mistake: ConfigMistake | undefined, state: ConfigState): boolean {
  const line = getCommandAndAncestors(cmd)
  return line.includes(state.command)
    ? false
    : isStoppedByDefaults(line, mistake, state) || isStoppedAsReader(line, mistake, state)
}

function isStoppedByDefaults(
  [cmd, ...above]: Line,
  mistake: ConfigMistake | undefined,
  state: ConfigState
): boolean {
  const key = mistake && commandKeyOf(mistake, state)
  // a command with options of its own inherits those of the ones above
  return (
    key === defaultsKeyOf(cmd) ||
    (getOwnOptions(cmd).some(isConfigurable) && (key === undefined || above.map(defaultsKeyOf).includes(key)))
  )
}

// as the setting of a plugin refuses to be read
function isStoppedAsReader(line: Line, mistake: ConfigMistake | undefined, state: ConfigState): boolean {
  return [...state.added].some(([setting, { readers }]) => {
    return (
      line.some((cmd) => {
        return readers.includes(cmd)
      }) &&
      (!mistake || isOfSettingOrNoCommand(mistake, setting, state))
    )
  })
}
