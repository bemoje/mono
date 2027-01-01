import type { ConsoleLike } from '@bemoje/cli/ConsoleLike'
import type { KeptPresets } from './KeptPresets'
import type { Option } from '@bemoje/cli/Option'
import { lineOptionsOf } from './lineOptionsOf'
import { omit } from 'es-toolkit/object/omit'
import { presetOptionsOf } from './presetOptionsOf'
import { readOptions } from '@bemoje/cli/readOptions'
import { splitWords } from '../splitWords'

/** Removes the preset of the name, and says so. Throws when there is none, and while something names it. */
export function removePreset({ command, file }: KeptPresets, name: string, logger: ConsoleLike): void {
  const config = file().loadOrDefaults()
  if (!Object.hasOwn(config.presets, name)) {
    throw new Error(`There is no preset ${name}.`)
  }
  const namers = namersOf(name, config.presets, presetOptionsOf(command))
  if (namers.length) {
    throw new Error(`The preset ${name} is named by ${namers.join(' and ')}: change that first.`)
  }
  file().update((current) => {
    return { ...current, presets: omit(current.presets, [name]) }
  })
  logger.log(`Removed the preset ${name}.`)
}

// the default of --presets and the other presets that name it
function namersOf(name: string, lines: Readonly<Record<string, string>>, options: readonly Option[]): string[] {
  const ofDefault = options.find((option) => {
    return option.long === 'presets'
  })?.defaultValue as string[] | undefined
  const others = Object.entries(lines)
    .filter(([other, line]) => {
      return other !== name && namesIn(line, options).includes(name)
    })
    .map(([other]) => {
      return `the preset ${other}`
    })
  return [...(ofDefault?.includes(name) ? ['the default of --presets'] : []), ...others]
}

// the presets that a line names, also one that cannot be read whole
function namesIn(line: string, options: readonly Option[]): string[] {
  return readOptions(cutWords(line), lineOptionsOf(options)).given.flatMap(({ option, values }) => {
    return option.long === 'presets' ? values : []
  })
}

// a line that cannot be cut into words names nothing
function cutWords(line: string): string[] {
  try {
    return splitWords(line)
  } catch {
    return []
  }
}
