import type { ICommand } from '@bemoje/cli/ICommand'
import type { PresetSections } from './PresetSections'
import { defaultsKeyOf } from '../../defaultsKeyOf'
import { getCommandAndAncestors } from '@bemoje/cli/getCommandAndAncestors'

/** The presets that the command has: its own and those of each command above it, of one name the nearest. */
export function presetLinesOn(sections: PresetSections, cmd: ICommand): Record<string, string> {
  const nearestLast = getCommandAndAncestors(cmd)
    .toReversed()
    .map((command) => {
      return sections[defaultsKeyOf(command)]
    })
  return Object.assign({}, ...nearestLast) as Record<string, string>
}
