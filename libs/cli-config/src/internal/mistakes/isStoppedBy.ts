import type { ConfigMistake } from '../../types/ConfigMistake'
import type { ICommand } from '@bemoje/cli/ICommand'
import type { KeptConfig } from '../file/KeptConfig'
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
export function isStoppedBy(cmd: ICommand, mistake: ConfigMistake | undefined, kept: KeptConfig): boolean {
  const line = getCommandAndAncestors(cmd)
  return line.includes(kept.command)
    ? false
    : isStoppedByDefaults(line, mistake, kept) || isStoppedAsReader(line, mistake, kept)
}

function isStoppedByDefaults(
  [cmd, ...above]: Line,
  mistake: ConfigMistake | undefined,
  kept: KeptConfig
): boolean {
  const key = mistake && commandKeyOf(mistake, kept)
  // a command with options of its own inherits those of the ones above
  return (
    key === defaultsKeyOf(cmd) ||
    (getOwnOptions(cmd).some(isConfigurable) && (key === undefined || above.map(defaultsKeyOf).includes(key)))
  )
}

// as the setting of a plugin refuses to be read
function isStoppedAsReader(line: Line, mistake: ConfigMistake | undefined, kept: KeptConfig): boolean {
  return [...kept.added].some(([setting, { readers }]) => {
    return (
      line.some((cmd) => {
        return readers.includes(cmd)
      }) &&
      (!mistake || isOfSettingOrNoCommand(mistake, setting, kept))
    )
  })
}
