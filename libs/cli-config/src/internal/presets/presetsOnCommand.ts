import type { ICommand } from '@bemoje/cli/ICommand'
import type { PresetStore } from './PresetStore'
import type { CommandPresets } from '../../types/CommandPresets'
import { presetLinesOn } from './presetLinesOn'
import { createPresetParser } from './createPresetParser'

/**
 * Gives the presets that a command can use, as the config file has them. Each use of the result reads the file again,
 * but for a parser of other lines.
 */
export function presetsOnCommand({ read, settings }: PresetStore, command: ICommand): CommandPresets {
  const linesNow = () => {
    return presetLinesOn(read(command), command)
  }
  const ofLines: CommandPresets['ofLines'] = (lines) => {
    return createPresetParser({ command, hintFor: settings.hintFor, lines })
  }
  const now = () => {
    return ofLines(linesNow())
  }
  return {
    get lines() {
      return linesNow()
    },
    expand: (input) => {
      return now().expand(input)
    },
    parse: (what, line) => {
      return now().parse(what, line)
    },
    assertValid: () => {
      now().assertValid()
    },
    ofLines,
  }
}
