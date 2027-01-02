import type { ParsedInput } from '@bemoje/cli/ParsedInput'
import type { ICommand } from '@bemoje/cli/ICommand'
import type { ConsoleLike } from '@bemoje/cli/ConsoleLike'
import type { PresetStore } from './PresetStore'
import { PRESET_NAME_PATTERN } from './PRESET_NAME_PATTERN'
import { defaultsKeyOf } from '../../defaultsKeyOf'
import { presetsOptionOf } from './presetsOptionOf'
import { presetsOnCommand } from './presetsOnCommand'
import { savedLineOf } from './savedLineOf'

/**
 * Saves options and arguments as the preset `name` of the command `cmd`, and prints the line. A preset of that name is
 * replaced.
 *
 * @throws When a preset cannot have that `name`, when the app does not let the preset be saved, and when the preset
 * cannot be used on the command, such as one that names itself. Other presets are not checked, so that one that cannot
 * be parsed can be replaced.
 */
export function writePreset(
  presetStore: PresetStore,
  cmd: ICommand,
  name: string,
  input: ParsedInput,
  logger: ConsoleLike
): void {
  if (!new RegExp(PRESET_NAME_PATTERN).test(name)) {
    throw new Error(
      `The name of a preset has no whitespace, does not start with - and is not __proto__: ${JSON.stringify(name)}`
    )
  }
  presetStore.settings.assertSavable?.(input, cmd)
  const line = savedLineOf(input)
  const naming = { option: presetsOptionOf(cmd), rawName: '--presets', isNegated: false, values: [name] }
  const presets = presetsOnCommand(presetStore, cmd)
  presets.ofLines({ ...presets.lines, [name]: line }).expand({ options: [naming], args: [] })
  const key = defaultsKeyOf(cmd)
  presetStore.update((sections) => {
    return { ...sections, [key]: { ...sections[key], [name]: line } }
  })
  logger.log(`Saved the preset ${name}: ${line}`)
}
