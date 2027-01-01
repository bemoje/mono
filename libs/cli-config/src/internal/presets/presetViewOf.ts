import type { ICommand } from '@bemoje/cli/ICommand'
import type { KeptPresets } from './KeptPresets'
import type { PresetParts } from './PresetParts'
import type { PresetView } from './PresetView'
import { defaultsKeyOf } from '../../defaultsKeyOf'
import { mapValues } from 'es-toolkit/object/mapValues'
import { presetHolderOf } from './presetHolderOf'
import { presetLinesOn } from './presetLinesOn'
import { writtenDefaultOn } from './writtenDefaultOn'

/** The presets of the parts as the command has them. */
export function presetViewOf(kept: KeptPresets, parts: PresetParts, cmd: ICommand): PresetView {
  const lines = presetLinesOn(parts, cmd)
  const byDefault = writtenDefaultOn(kept, cmd)
  return {
    command: cmd,
    hintFor: kept.settings.hintFor,
    lines,
    key: defaultsKeyOf(cmd),
    // there is one: the line is that of a part
    holders: mapValues(lines, (_line, name) => {
      return presetHolderOf(parts, cmd, name)!
    }),
    byDefault: byDefault && {
      key: byDefault.key,
      names: Array.isArray(byDefault.written) ? byDefault.written.map(String) : [],
    },
    isReadingAll: !!kept.settings.readsEveryPreset?.(cmd),
  }
}
