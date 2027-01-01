import type { ConfigMistake } from '../types/ConfigMistake'
import type { KeptConfig } from './KeptConfig'
import { commandKeyOf } from './commandKeyOf'

/** Whether the mistake is in the setting, or neither in a setting nor in the defaults of a command. */
export function isOfSettingOrNoCommand(mistake: ConfigMistake, setting: string, kept: KeptConfig): boolean {
  const [top] = mistake.place
  return top === setting || (commandKeyOf(mistake, kept) === undefined && !kept.added.has(top))
}
