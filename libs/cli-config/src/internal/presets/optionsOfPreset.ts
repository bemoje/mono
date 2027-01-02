import type { ParsedInput } from '@bemoje/cli/ParsedInput'
import type { PresetsByLines } from './PresetsByLines'
import { isNamingPresets } from './isNamingPresets'
import { joinInputs } from './joinInputs'
import { parsePresetLine } from './parsePresetLine'

/**
 * Parses the preset `name` into options and arguments, and expands the presets that it names. The options of those
 * presets take the place of the option that names them, and their arguments come after the arguments of this preset.
 *
 * @throws When the preset, or one that it names, cannot be parsed or names itself.
 */
export function optionsOfPreset(
  presets: PresetsByLines,
  name: string,
  /** The names of the presets that led to this preset, the first one first. */
  path: readonly string[] = []
): ParsedInput {
  if (path.includes(name)) {
    const cycle = [...path.slice(path.indexOf(name)), name]
    throw new Error(`The preset ${name} names itself: ${cycle.join(' > ')}.`)
  }
  const { options, args } = parsePresetLine(presets, `The preset ${name}`, presets.lines[name])
  const expanded = options.flatMap((entry): ParsedInput[] => {
    return isNamingPresets(entry)
      ? entry.values.map((named) => {
          return optionsOfPreset(presets, named, [...path, name])
        })
      : [{ options: [entry], args: [] }]
  })
  return joinInputs([{ options: [], args }, ...expanded])
}
