import type { GivenOption } from '@bemoje/cli/GivenOption'
import type { PresetsByLines } from './PresetsByLines'
import { defaultNamesProblem } from './defaultNamesProblem'
import { defaultOf } from '@bemoje/cli/defaultOf'
import { defaultsKeyOf } from '../../defaultsKeyOf'
import { isConfigurable } from '@bemoje/cli/isConfigurable'
import { isNamingPresets } from './isNamingPresets'
import { namesProblem } from './namesProblem'
import { optionsOfPreset } from './optionsOfPreset'
import { partition } from 'es-toolkit/array/partition'
import { presetsOptionOf } from './presetsOptionOf'

/**
 * The options given, each that names presets followed by what those hold, those of the default when none names any. A
 * preset may hold an option that is hidden from the config on the command: one that is given throws, and of one of the
 * default, which no one typed, that option is left out.
 */
export function expandByPresets(presets: PresetsByLines, given: readonly GivenOption[]): GivenOption[] {
  const isByDefault = !given.some(isNamingPresets)
  const byDefault = isByDefault ? namedByDefault(presets) : []
  return [...byDefault, ...given].flatMap((entry) => {
    return isNamingPresets(entry) ? [entry, ...optionsNamedBy(presets, entry, { isByDefault })] : [entry]
  })
}

function namedByDefault({ command, lines }: PresetsByLines): GivenOption[] {
  const option = presetsOptionOf(command)
  // also one that no config sets: the app's own default names presets too
  const { value, sources } = defaultOf(option, command)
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

function optionsNamedBy(
  presets: PresetsByLines,
  named: GivenOption,
  { isByDefault }: { isByDefault: boolean }
): GivenOption[] {
  const problem = namesProblem(named, Object.keys(presets.lines))
  if (problem) {
    throw new Error(problem)
  }
  return named.values.flatMap((name) => {
    const [taken, [hidden]] = partition(optionsOfPreset(presets, name), ({ option }) => {
      return isConfigurable(option) || !!option.isArgument
    })
    if (hidden && !isByDefault) {
      throw new Error(
        `The preset ${name} cannot be used by "${defaultsKeyOf(presets.command)}": it holds --${hidden.option.long}, which is hidden from the config there.`
      )
    }
    return taken
  })
}
