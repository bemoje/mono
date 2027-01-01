import type { ICommand } from '@bemoje/cli/ICommand'
import type { KeptPresets } from './KeptPresets'
import type { PresetParts } from './PresetParts'
import { defaultsKeyOf } from '../../defaultsKeyOf'
import { presetHolderOf } from './presetHolderOf'
import { presetLinesOn } from './presetLinesOn'
import { presetNamesIn } from './presetNamesIn'
import { presetOptionsOf } from './presetOptionsOf'
import { uniq } from 'es-toolkit/array/uniq'
import { writtenDefaultOn } from './writtenDefaultOn'

/**
 * What names the preset of the command: the default of `--presets` and the other presets, also those from above, of each
 * command that has it by that name, its own and those below it.
 */
export function namersOfPreset(kept: KeptPresets, parts: PresetParts, cmd: ICommand, name: string): string[] {
  const key = defaultsKeyOf(cmd)
  const readers = kept.takers().filter((taker) => {
    return presetHolderOf(parts, taker, name) === key
  })
  const isOfDefault = readers.some((reader) => {
    return [writtenDefaultOn(kept, reader)?.written].flat().includes(name)
  })
  const presets = readers.flatMap((reader) => {
    const options = presetOptionsOf(reader)
    return Object.entries(presetLinesOn(parts, reader))
      .filter(([other, line]) => {
        return other !== name && presetNamesIn(line, options).includes(name)
      })
      .map(([other]) => {
        const holder = presetHolderOf(parts, reader, other)
        return holder === key ? `the preset ${other}` : `the preset ${other} of "${holder}"`
      })
  })
  return [...(isOfDefault ? ['the default of --presets'] : []), ...uniq(presets)]
}
