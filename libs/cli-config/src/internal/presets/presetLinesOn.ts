import type { ICommand } from '@bemoje/cli/ICommand'
import type { PresetParts } from './PresetParts'
import { defaultsKeyOf } from '../../defaultsKeyOf'
import { getCommandAndAncestors } from '@bemoje/cli/getCommandAndAncestors'

/** The presets that the command has: its own and those of each command above it, of one name the nearest. */
export function presetLinesOn(parts: PresetParts, cmd: ICommand): Record<string, string> {
  const nearestLast = getCommandAndAncestors(cmd)
    .toReversed()
    .map((holder) => {
      return parts[defaultsKeyOf(holder)]
    })
  return Object.assign({}, ...nearestLast) as Record<string, string>
}
