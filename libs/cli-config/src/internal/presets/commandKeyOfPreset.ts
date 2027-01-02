import type { ICommand } from '@bemoje/cli/ICommand'
import type { PresetSections } from './PresetSections'
import { defaultsKeyOf } from '../../defaultsKeyOf'
import { getCommandAndAncestors } from '@bemoje/cli/getCommandAndAncestors'

/** The key of the command whose preset the name is on `cmd`: the nearest that has one of it, if any. */
export function commandKeyOfPreset(sections: PresetSections, cmd: ICommand, name: string): string | undefined {
  return getCommandAndAncestors(cmd)
    .map(defaultsKeyOf)
    .find((key) => {
      return Object.hasOwn(sections[key] ?? {}, name)
    })
}
