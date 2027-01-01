import type { GivenOption } from '@bemoje/cli/GivenOption'
import type { PresetsByLines } from './PresetsByLines'
import { defaultOf } from '@bemoje/cli/defaultOf'
import { defaultNamesProblem } from './defaultNamesProblem'
import { isNamingPresets } from './isNamingPresets'
import { namesProblem } from './namesProblem'
import { optionsOfPreset } from './optionsOfPreset'
import { presetOptionsOf } from './presetOptionsOf'

/** The options given, each that names presets followed by what those hold, those of the default when none names any. */
export function expandByPresets(presets: PresetsByLines, given: readonly GivenOption[]): GivenOption[] {
  const byDefault = given.some(isNamingPresets) ? [] : namedByDefault(presets)
  return [...byDefault, ...given].flatMap((entry) => {
    return isNamingPresets(entry) ? [entry, ...optionsNamedBy(presets, entry)] : [entry]
  })
}

function namedByDefault({ command, lines }: PresetsByLines): GivenOption[] {
  const option = presetOptionsOf(command).find(({ long }) => {
    return long === 'presets'
  })
  // the schema of a config and the reading of a variable give a list
  const names = option && (defaultOf(option, command).value as string[] | undefined)
  if (!option || !names?.length) {
    return []
  }
  const naming = { option, rawName: '--presets', isNegated: false, values: [...names] }
  const problem = defaultNamesProblem(naming, Object.keys(lines))
  if (problem) {
    throw new Error(problem)
  }
  return [naming]
}

function optionsNamedBy(presets: PresetsByLines, named: GivenOption): GivenOption[] {
  const problem = namesProblem(named, Object.keys(presets.lines))
  if (problem) {
    throw new Error(problem)
  }
  return named.values.flatMap((name) => {
    return optionsOfPreset(presets, name)
  })
}
