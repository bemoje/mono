import type { ICommand } from '@bemoje/cli/ICommand'
import type { KeptPresets } from './KeptPresets'
import { defaultsKeyOf } from '../../defaultsKeyOf'
import { getCommandAndAncestors } from '@bemoje/cli/getCommandAndAncestors'

/**
 * The default of `--presets` that the file sets for the command, as it is written, and the key of the part that has it:
 * the nearest one of the command and of those above it. Nothing where none has one.
 */
export function writtenDefaultOn(
  { takes, writtenDefaultOf }: KeptPresets,
  cmd: ICommand
): { key: string; written: unknown } | undefined {
  return getCommandAndAncestors(cmd)
    .filter(takes)
    .map((holder) => {
      return { key: defaultsKeyOf(holder), written: writtenDefaultOf(holder) }
    })
    .find(({ written }) => {
      return written !== undefined
    })
}
