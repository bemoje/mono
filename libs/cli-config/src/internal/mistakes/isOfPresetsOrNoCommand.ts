import type { ConfigMistake } from '../../types/ConfigMistake'
import type { ConfigState } from '../file/ConfigState'
import { commandKeyOf } from './commandKeyOf'

/** Whether the mistake is in the presets, or is not one of a command: nothing is written over it. */
export function isOfPresetsOrNoCommand(mistake: ConfigMistake, state: ConfigState): boolean {
  return mistake.place[0] === 'presets' || commandKeyOf(mistake, state) === undefined
}
