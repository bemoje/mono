import type { ConfigMistake } from '../types/ConfigMistake'
import type { ICommand } from '@bemoje/cli/ICommand'
import { InvalidConfigError } from './InvalidConfigError'
import type { KeptConfig } from './KeptConfig'
import { commandKeyOf } from './commandKeyOf'
import { defaultsKeyOf } from '../defaultsKeyOf'
import { getCommandAndAncestors } from '@bemoje/cli/getCommandAndAncestors'
import { isConfigurable } from './isConfigurable'

/**
 * Why the command cannot run with the config as it is, if it cannot. The config command and those below it always can.
 */
export function errorFor(cmd: ICommand, kept: KeptConfig): Error | undefined {
  const line = getCommandAndAncestors(cmd)
  if (line.includes(kept.command)) {
    return undefined
  }
  const declaresDefaults = cmd.options.some(isConfigurable)
  if (kept.failure) {
    return declaresDefaults ? kept.failure : undefined
  }
  const keys = line.map(defaultsKeyOf)
  const concerns = (mistake: ConfigMistake): boolean => {
    const key = commandKeyOf(mistake, kept)
    if (key !== undefined) {
      // a command with options of its own inherits those of the ones above
      return key === keys[0] || (declaresDefaults && keys.includes(key))
    }
    const taker = kept.added.get(mistake.place[0])?.taker
    return taker ? taker === cmd : declaresDefaults
  }
  const concerning = kept.mistakes.filter(concerns)
  return concerning.length ? new InvalidConfigError(concerning) : undefined
}
