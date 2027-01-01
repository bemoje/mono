import type { ConsoleLike } from '@bemoje/cli/ConsoleLike'
import type { ICommand } from '@bemoje/cli/ICommand'
import type { KeptPresets } from './KeptPresets'
import { defaultsKeyOf } from '../../defaultsKeyOf'
import { namersOfPreset } from './namersOfPreset'
import { omit } from 'es-toolkit/object/omit'

/** Removes the preset of the name of the command, and says so. Throws when there is none, and while something names it. */
export function removePreset(kept: KeptPresets, cmd: ICommand, name: string, logger: ConsoleLike): void {
  const parts = kept.read()
  const key = defaultsKeyOf(cmd)
  if (!Object.hasOwn(parts[key] ?? {}, name)) {
    throw new Error(`There is no preset ${name} of "${key}".`)
  }
  const namers = namersOfPreset(kept, parts, cmd, name)
  if (namers.length) {
    throw new Error(`The preset ${name} is named by ${namers.join(' and ')}: change that first.`)
  }
  kept.update((current) => {
    const rest = omit(current[key], [name])
    // a command with no preset has no key
    return Object.keys(rest).length ? { ...current, [key]: rest } : omit(current, [key])
  })
  logger.log(`Removed the preset ${name}.`)
}
