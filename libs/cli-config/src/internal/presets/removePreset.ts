import type { ConsoleLike } from '@bemoje/cli/ConsoleLike'
import type { ICommand } from '@bemoje/cli/ICommand'
import type { PresetStore } from './PresetStore'
import { defaultsKeyOf } from '../../defaultsKeyOf'
import { referencesToPreset } from './referencesToPreset'
import { omit } from 'es-toolkit/object/omit'

/** Removes the preset of the name of the command, and says so. Throws when there is none, and while something names it. */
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
    // a command with no preset has no key
    return Object.keys(rest).length ? { ...current, [key]: rest } : omit(current, [key])
  })
  logger.log(`Removed the preset ${name}.`)
}
