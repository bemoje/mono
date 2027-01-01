import type { ConsoleLike } from '@bemoje/cli/ConsoleLike'
import type { KeptPresets } from './KeptPresets'
import type { Option } from '@bemoje/cli/Option'
import { omit } from 'es-toolkit/object/omit'
import { presetNamesIn } from './presetNamesIn'
import { presetOptionsOf } from './presetOptionsOf'

/** Removes the preset of the name, and says so. Throws when there is none, and while something names it. */
export function removePreset(
  { command, setting, writtenDefaults }: KeptPresets,
  name: string,
  logger: ConsoleLike
): void {
  const lines = setting.read()
  if (!Object.hasOwn(lines, name)) {
    throw new Error(`There is no preset ${name}.`)
  }
  const isOfDefault = writtenDefaults().some(({ written }) => {
    return [written].flat().includes(name)
  })
  const namers = [
    ...(isOfDefault ? ['the default of --presets'] : []),
    ...presetsNaming(name, lines, presetOptionsOf(command)),
  ]
  if (namers.length) {
    throw new Error(`The preset ${name} is named by ${namers.join(' and ')}: change that first.`)
  }
  setting.update((current) => {
    return omit(current, [name])
  })
  logger.log(`Removed the preset ${name}.`)
}

// the others that name it
function presetsNaming(
  name: string,
  lines: Readonly<Record<string, string>>,
  options: readonly Option[]
): string[] {
  return Object.entries(lines)
    .filter(([other, line]) => {
      return other !== name && presetNamesIn(line, options).includes(name)
    })
    .map(([other]) => {
      return `the preset ${other}`
    })
}
