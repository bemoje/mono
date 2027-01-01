import type { GivenOption } from '@bemoje/cli/GivenOption'
import type { ICommand } from '@bemoje/cli/ICommand'
import type { PresetsByLines } from './PresetsByLines'
import { defaultOf } from '@bemoje/cli/defaultOf'
import { defaultNamesProblem } from './defaultNamesProblem'
import { findConfigurableCommand } from '@bemoje/cli/findConfigurableCommand'
import { getOwnOptions } from '@bemoje/cli/getOwnOptions'
import { isNamingPresets } from './isNamingPresets'
import { namesProblem } from './namesProblem'
import { optionsOfPreset } from './optionsOfPreset'

/**
 * The options given, each that names presets followed by what those hold, those of the default when none names any. The
 * default is the one of the command that takes the command line, and what a preset holds of an option that no config
 * sets there is left out.
 */
export function expandByPresets(
  presets: PresetsByLines,
  given: readonly GivenOption[],
  taking: ICommand = presets.command
): GivenOption[] {
  const byDefault = given.some(isNamingPresets) ? [] : namedByDefault(presets, taking)
  const isSetThere = ({ option }: GivenOption) => {
    return !!findConfigurableCommand(option, taking)
  }
  return [...byDefault, ...given].flatMap((entry) => {
    return isNamingPresets(entry) ? [entry, ...optionsNamedBy(presets, entry).filter(isSetThere)] : [entry]
  })
}

function namedByDefault({ command, lines }: PresetsByLines, taking: ICommand): GivenOption[] {
  // also one that no config sets: the default of the developer names presets too
  const option = getOwnOptions(command).find(({ long }) => {
    return long === 'presets'
  })
  if (!option) {
    return []
  }
  const { value, sources } = defaultOf(option, taking)
  // the schema of a config and the reading of a variable give a list
  const naming = { option, rawName: '--presets', isNegated: false, values: [...((value as string[]) ?? [])] }
  if (!naming.values.length) {
    return []
  }
  const other = sources.find(({ name }) => {
    return name !== 'config'
  })
  const problem = defaultNamesProblem(naming, Object.keys(lines), other?.name)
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
