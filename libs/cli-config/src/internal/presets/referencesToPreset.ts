import type { ICommand } from '@bemoje/cli/ICommand'
import type { PresetStore } from './PresetStore'
import type { PresetSections } from './PresetSections'
import { defaultsKeyOf } from '../../defaultsKeyOf'
import { commandKeyOfPreset } from './commandKeyOfPreset'
import { presetLinesOn } from './presetLinesOn'
import { presetNamesIn } from './presetNamesIn'
import { presetOptionsOf } from './presetOptionsOf'
import { uniq } from 'es-toolkit/array/uniq'

/**
 * What names the preset of the command: the default of `--presets` and the other presets, also those from above, of each
 * command that has it by that name, its own and those below it.
 */
export function referencesToPreset(
  presetStore: PresetStore,
  sections: PresetSections,
  cmd: ICommand,
  name: string
): string[] {
  const key = defaultsKeyOf(cmd)
  const commandsWithPreset = presetStore.acceptingCommands().filter((candidate) => {
    return commandKeyOfPreset(sections, candidate, name) === key
  })
  const isOfDefault = commandsWithPreset.some((command) => {
    return [presetStore.writtenDefaultOf(command)].flat().includes(name)
  })
  const presets = commandsWithPreset.flatMap((command) => {
    const options = presetOptionsOf(command)
    return Object.entries(presetLinesOn(sections, command))
      .filter(([other, line]) => {
        return other !== name && presetNamesIn(line, options).includes(name)
      })
      .map(([other]) => {
        const commandKey = commandKeyOfPreset(sections, command, other)
        return commandKey === key ? `the preset ${other}` : `the preset ${other} of "${commandKey}"`
      })
  })
  return [...(isOfDefault ? ['the default of --presets'] : []), ...uniq(presets)]
}
