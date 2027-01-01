import type { ICommand } from '@bemoje/cli/ICommand'
import type { PresetsOfCommand } from './types/PresetsOfCommand'
import { expandByPresets } from './internal/expandByPresets'
import { keptPresetsOf } from './internal/keptPresetsOf'
import { optionsOfPreset } from './internal/optionsOfPreset'
import { readLineOfPreset } from './internal/readLineOfPreset'

/** The presets of the CLI of the command, which are there once its commands are complete. */
export function presetsOf(
  cmd: ICommand,
  /** the line of each preset by its name: read from the config file, once, when left out */
  lines?: Readonly<Record<string, string>>
): PresetsOfCommand {
  const kept = keptPresetsOf(cmd)
  const presets = { ...kept, lines: lines ?? kept.file().loadOrDefaults().presets }
  return {
    lines: presets.lines,
    expand: (given) => {
      return expandByPresets(presets, given)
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
