import type { GivenOption } from '@bemoje/cli/GivenOption'
import type { PresetsByLines } from './PresetsByLines'
import { isNamingPresets } from './isNamingPresets'
import { readLineOfPreset } from './readLineOfPreset'

/** The options of a preset, with those of the presets that it names in place of their names. */
export function optionsOfPreset(
  presets: PresetsByLines,
  name: string,
  /** the presets that name this one, the outermost first */
  path: readonly string[] = []
): GivenOption[] {
  if (path.includes(name)) {
    const cycle = [...path.slice(path.indexOf(name)), name]
    throw new Error(`The preset ${name} names itself: ${cycle.join(' > ')}.`)
  }
  return readLineOfPreset(presets, `The preset ${name}`, presets.lines[name]).flatMap((entry) => {
    return isNamingPresets(entry)
      ? entry.values.flatMap((named) => {
          return optionsOfPreset(presets, named, [...path, name])
        })
      : [entry]
  })
}
