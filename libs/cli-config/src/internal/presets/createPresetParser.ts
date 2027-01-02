import type { PresetsByLines } from './PresetsByLines'
import type { PresetParser } from '../../types/PresetParser'
import { expandByPresets } from './expandByPresets'
import { optionsOfPreset } from './optionsOfPreset'
import { parsePresetLine } from './parsePresetLine'

/** Reads the presets by the lines that it is handed, of which a preset may name others. */
export function createPresetParser(presets: PresetsByLines): PresetParser {
  return {
    lines: presets.lines,
    expand: (input) => {
      return expandByPresets(presets, input)
    },
    parse: (what, line) => {
      return parsePresetLine(presets, what, line)
    },
    assertValid: () => {
      expandByPresets(presets, { options: [], args: [] })
      for (const name of Object.keys(presets.lines)) {
        optionsOfPreset(presets, name)
      }
    },
  }
}
