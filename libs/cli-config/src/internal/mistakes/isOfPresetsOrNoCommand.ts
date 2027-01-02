import type { ConfigMistake } from '../../types/ConfigMistake'
import type { ConfigState } from '../file/ConfigState'
import { commandKeyOf } from './commandKeyOf'

/**
 * Whether a mistake is in the presets or belongs to no command. While a config has such a mistake, no change of the
 * presets is saved to it.
 */
export function isOfPresetsOrNoCommand(mistake: ConfigMistake, state: ConfigState): boolean {
  return mistake.place[0] === 'presets' || commandKeyOf(mistake, state) === undefined
}
