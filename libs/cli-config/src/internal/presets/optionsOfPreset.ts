import type { ParsedInput } from '@bemoje/cli/ParsedInput'
import type { PresetsByLines } from './PresetsByLines'
import { isNamingPresets } from './isNamingPresets'
import { joinInputs } from './joinInputs'
import { readLineOfPreset } from './readLineOfPreset'

/**
 * The options and arguments of a preset. The options of the presets that it names are in place of their names, and the
 * arguments of those come after its own.
 */
export function optionsOfPreset(
  presets: PresetsByLines,
  name: string,
  /** the presets that name this one, the outermost first */
  path: readonly string[] = []
): ParsedInput {
  if (path.includes(name)) {
    const cycle = [...path.slice(path.indexOf(name)), name]
    throw new Error(`The preset ${name} names itself: ${cycle.join(' > ')}.`)
  }
  const { options, args } = readLineOfPreset(presets, `The preset ${name}`, presets.lines[name])
  const expanded = options.flatMap((entry): ParsedInput[] => {
    return isNamingPresets(entry)
      ? entry.values.map((named) => {
          return optionsOfPreset(presets, named, [...path, name])
        })
      : [{ options: [entry], args: [] }]
  })
  return joinInputs([{ options: [], args }, ...expanded])
}
