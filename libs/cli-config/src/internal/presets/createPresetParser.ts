import type { PresetsByLines } from './PresetsByLines'
import type { PresetParser } from '../../types/PresetParser'
import { expandByPresets } from './expandByPresets'
import { optionsOfPreset } from './optionsOfPreset'
import { parsePresetLine } from './parsePresetLine'

/** Creates the parser of the presets of one command, from lines that are read already. */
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
