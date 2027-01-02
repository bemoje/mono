import type { ICommand } from '@bemoje/cli/ICommand'
import type { PresetStore } from './PresetStore'
import type { PresetSections } from './PresetSections'
import type { PresetView } from './PresetView'
import { defaultsKeyOf } from '../../defaultsKeyOf'
import { mapValues } from 'es-toolkit/object/mapValues'
import { commandKeyOfPreset } from './commandKeyOfPreset'
import { presetLinesOn } from './presetLinesOn'

/** Creates the view of one command on the presets in `sections`. */
export function presetViewOf(presetStore: PresetStore, sections: PresetSections, cmd: ICommand): PresetView {
  const lines = presetLinesOn(sections, cmd)
  const written = presetStore.writtenDefaultOf(cmd)
  return {
    command: cmd,
    hintFor: presetStore.settings.hintFor,
    lines,
    key: defaultsKeyOf(cmd),
    // there is a key, because each line comes from one of the sections
    commandKeys: mapValues(lines, (_line, name) => {
      return commandKeyOfPreset(sections, cmd, name)!
    }),
    namesByDefault: Array.isArray(written) ? written.map(String) : [],
    isParsingAll: !!presetStore.settings.parsesEveryPreset?.(cmd),
  }
}
