import type { ConsoleLike } from '@bemoje/cli/ConsoleLike'
import type { ICommand } from '@bemoje/cli/ICommand'
import type { PresetStore } from './PresetStore'
import { defaultsKeyOf } from '../../defaultsKeyOf'
import { referencesToPreset } from './referencesToPreset'
import { omit } from 'es-toolkit/object/omit'

/**
 * Removes a preset that is saved for the command `cmd`, and prints that it did.
 *
 * @throws When the command has no preset of that `name`, and when another preset or the default of `--presets` names
 * it.
 */
export function removePreset(presetStore: PresetStore, cmd: ICommand, name: string, logger: ConsoleLike): void {
  const sections = presetStore.read()
  const key = defaultsKeyOf(cmd)
  if (!Object.hasOwn(sections[key] ?? {}, name)) {
    throw new Error(`There is no preset ${name} of "${key}".`)
  }
  const references = referencesToPreset(presetStore, sections, cmd, name)
  if (references.length) {
    throw new Error(`The preset ${name} is named by ${references.join(' and ')}: change that first.`)
  }
  presetStore.update((current) => {
    const rest = omit(current[key], [name])
    // the section of a command is removed with its last preset
    return Object.keys(rest).length ? { ...current, [key]: rest } : omit(current, [key])
  })
  logger.log(`Removed the preset ${name}.`)
}
