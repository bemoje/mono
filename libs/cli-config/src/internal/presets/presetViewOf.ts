import type { ICommand } from '@bemoje/cli/ICommand'
import type { PresetStore } from './PresetStore'
import type { PresetSections } from './PresetSections'
import type { PresetView } from './PresetView'
import { defaultsKeyOf } from '../../defaultsKeyOf'
import { mapValues } from 'es-toolkit/object/mapValues'
import { commandKeyOfPreset } from './commandKeyOfPreset'
import { presetLinesOn } from './presetLinesOn'

/** The presets of the parts as the command has them. */
export function presetViewOf(presetStore: PresetStore, sections: PresetSections, cmd: ICommand): PresetView {
  const lines = presetLinesOn(sections, cmd)
  const written = presetStore.writtenDefaultOf(cmd)
  return {
    command: cmd,
    hintFor: presetStore.settings.hintFor,
    lines,
    key: defaultsKeyOf(cmd),
    // there is one: the line is that of a part
    commandKeys: mapValues(lines, (_line, name) => {
      return commandKeyOfPreset(sections, cmd, name)!
    }),
    namesByDefault: Array.isArray(written) ? written.map(String) : [],
    isParsingAll: !!presetStore.settings.parsesEveryPreset?.(cmd),
  }
}
