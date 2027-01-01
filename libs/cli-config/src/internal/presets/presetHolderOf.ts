import type { ICommand } from '@bemoje/cli/ICommand'
import type { PresetParts } from './PresetParts'
import { defaultsKeyOf } from '../../defaultsKeyOf'
import { getCommandAndAncestors } from '@bemoje/cli/getCommandAndAncestors'

/** The key of the command whose preset the name is on `cmd`: the nearest that has one of it, if any. */
export function presetHolderOf(parts: PresetParts, cmd: ICommand, name: string): string | undefined {
  return getCommandAndAncestors(cmd)
    .map(defaultsKeyOf)
    .find((key) => {
      return Object.hasOwn(parts[key] ?? {}, name)
    })
}
