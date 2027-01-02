import type { ICommand } from '@bemoje/cli/ICommand'
import type { PresetSections } from './PresetSections'
import { defaultsKeyOf } from '../../defaultsKeyOf'
import { getCommandAndAncestors } from '@bemoje/cli/getCommandAndAncestors'

/**
 * Gives the line of each preset that a command can use: the presets saved for it, and the presets saved for the
 * commands above it. When two presets have the same name, the nearest to the command is used.
 */
export function presetLinesOn(sections: PresetSections, cmd: ICommand): Record<string, string> {
  const nearestLast = getCommandAndAncestors(cmd)
    .toReversed()
    .map((command) => {
      return sections[defaultsKeyOf(command)]
    })
  return Object.assign({}, ...nearestLast) as Record<string, string>
}
