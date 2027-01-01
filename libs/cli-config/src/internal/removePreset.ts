import type { ConsoleLike } from '@bemoje/cli/ConsoleLike'
import type { Option } from '@bemoje/cli/Option'
import type { Presets } from '../Presets'
import { lineOptionsOf } from './lineOptionsOf'
import { omit } from 'es-toolkit/object/omit'
import { readOptions } from '@bemoje/cli/readOptions'
import { splitWords } from '../splitWords'

/** Removes the preset of the name, and says so. Throws when there is none, and while another names it. */
export function removePreset(presets: Presets, name: string, logger: ConsoleLike): void {
  const config = presets.configFile.load()
  if (!Object.hasOwn(config.presets, name)) {
    throw new Error(`There is no preset ${name}.`)
  }
  const lines: [string, string][] = [
    ['the defaultPreset', config.defaultPreset],
    ...Object.entries(config.presets)
      .filter(([other]) => {
        return other !== name
      })
      .map(([other, line]): [string, string] => {
        return [`the preset ${other}`, line]
      }),
  ]
  const namers = lines.filter(([, line]) => {
    return namesIn(line, presets.settings.options).includes(name)
  })
  if (namers.length) {
    const who = namers.map(([namer]) => {
      return namer
    })
    throw new Error(`The preset ${name} is named by ${who.join(' and ')}: change that first.`)
  }
  presets.configFile.update((current) => {
    return { ...current, presets: omit(current.presets, [name]) }
  })
  logger.log(`Removed the preset ${name}.`)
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
