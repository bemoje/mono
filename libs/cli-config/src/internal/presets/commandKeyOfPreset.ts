import type { ICommand } from '@bemoje/cli/ICommand'
import type { PresetSections } from './PresetSections'
import { defaultsKeyOf } from '../../defaultsKeyOf'
import { getCommandAndAncestors } from '@bemoje/cli/getCommandAndAncestors'

/**
 * Finds the preset that a name stands for on the command `cmd`, and gives the key of the command that it is saved for.
 * The presets of the command itself are looked at first, then the presets of the commands above it, the nearest first.
 * It is undefined when there is no such preset.
 */
export function commandKeyOfPreset(sections: PresetSections, cmd: ICommand, name: string): string | undefined {
  return getCommandAndAncestors(cmd)
    .map(defaultsKeyOf)
    .find((key) => {
      return Object.hasOwn(sections[key] ?? {}, name)
    })
}
