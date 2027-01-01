import type { PresetsByLines } from './PresetsByLines'
import type { PresetsOfLines } from '../../types/PresetsOfLines'
import { expandByPresets } from './expandByPresets'
import { optionsOfPreset } from './optionsOfPreset'
import { readLineOfPreset } from './readLineOfPreset'

/** Reads the presets by the lines that it is handed, of which a preset may name others. */
export function presetsOfLines(presets: PresetsByLines): PresetsOfLines {
  return {
    lines: presets.lines,
    expand: (given, taking) => {
      return expandByPresets(presets, given, taking)
    },
    read: (what, line) => {
      return readLineOfPreset(presets, what, line)
    },
    assertValid: () => {
      expandByPresets(presets, [])
      for (const name of Object.keys(presets.lines)) {
        optionsOfPreset(presets, name)
      }
    },
  }
}
