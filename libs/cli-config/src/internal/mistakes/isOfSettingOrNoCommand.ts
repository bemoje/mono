import type { ConfigMistake } from '../../types/ConfigMistake'
import type { ConfigState } from '../file/ConfigState'
import { commandKeyOf } from './commandKeyOf'

/** Whether the mistake is in the setting, or neither in a setting nor in the defaults of a command. */
export function isOfSettingOrNoCommand(mistake: ConfigMistake, setting: string, state: ConfigState): boolean {
  return mistake.place[0] === setting || commandKeyOf(mistake, state) === undefined
}
