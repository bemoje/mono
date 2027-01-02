import type { PresetsByLines } from './PresetsByLines'
import type { PresetsOfLines } from '../../types/PresetsOfLines'
import { expandByPresets } from './expandByPresets'
import { optionsOfPreset } from './optionsOfPreset'
import { readLineOfPreset } from './readLineOfPreset'

/** Reads the presets by the lines that it is handed, of which a preset may name others. */
export function presetsOfLines(presets: PresetsByLines): PresetsOfLines {
  return {
    lines: presets.lines,
    expand: (input) => {
      return expandByPresets(presets, input)
    },
    read: (what, line) => {
      return readLineOfPreset(presets, what, line)
    },
    assertValid: () => {
      expandByPresets(presets, { options: [], args: [] })
      for (const name of Object.keys(presets.lines)) {
        optionsOfPreset(presets, name)
      }
    },
  }
}
