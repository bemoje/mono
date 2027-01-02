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
 * Saves the options and arguments as the preset of the name of the command, in place of one of that name, and says so. Throws for a
 * name that a preset cannot have, and for options that cannot be read on the command with what they name: the rest of
 * the config is not checked, so that a preset that cannot be read can be replaced.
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
