import type { ICommand } from '@bemoje/cli/ICommand'
import type { KeptPresets } from './KeptPresets'
import type { PresetsPlugin } from '../../types/PresetsPlugin'
import { presetLinesOn } from './presetLinesOn'
import { presetsOfLines } from './presetsOfLines'

/** The presets of the command as the config file has them, read at each call. */
export function presetsPluginOf({ read, settings }: KeptPresets, command: ICommand): PresetsPlugin {
  const linesNow = () => {
    return presetLinesOn(read(command), command)
  }
  const ofLines: PresetsPlugin['ofLines'] = (lines) => {
    return presetsOfLines({ command, hintFor: settings.hintFor, lines })
  }
  const now = () => {
    return ofLines(linesNow())
  }
  return {
    get lines() {
      return linesNow()
    },
    expand: (given) => {
      return now().expand(given)
    },
    read: (what, line) => {
      return now().read(what, line)
    },
    assertValid: () => {
      now().assertValid()
    },
    ofLines,
  }
}
