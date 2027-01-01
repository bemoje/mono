import type { GivenOption } from '@bemoje/cli/GivenOption'
import type { ICommand } from '@bemoje/cli/ICommand'
import type { PresetsByLines } from './PresetsByLines'
import { defaultOf } from '@bemoje/cli/defaultOf'
import { defaultNamesProblem } from './defaultNamesProblem'
import { defaultsKeyOf } from '../../defaultsKeyOf'
import { findConfigurableCommand } from '@bemoje/cli/findConfigurableCommand'
import { getOwnOptions } from '@bemoje/cli/getOwnOptions'
import { isNamingPresets } from './isNamingPresets'
import { namesProblem } from './namesProblem'
import { optionsOfPreset } from './optionsOfPreset'
import { partition } from 'es-toolkit/array/partition'

/**
 * The options given, each that names presets followed by what those hold, those of the default when none names any. The
 * default is the one of the command that takes the command line. A preset may hold an option that is hidden from the
 * config there: one that is given throws, and of one of the default, which no one typed, that option is left out.
 */
export function expandByPresets(
  presets: PresetsByLines,
  given: readonly GivenOption[],
  taking: ICommand = presets.command
): GivenOption[] {
  const isByDefault = !given.some(isNamingPresets)
  const byDefault = isByDefault ? namedByDefault(presets, taking) : []
  return [...byDefault, ...given].flatMap((entry) => {
    return isNamingPresets(entry) ? [entry, ...optionsNamedBy(presets, entry, taking, { isByDefault })] : [entry]
  })
}

function namedByDefault({ command, lines }: PresetsByLines, taking: ICommand): GivenOption[] {
  // also one that no config sets: the app's own default names presets too.
  // There is one: the command took the presets
  const option = getOwnOptions(command).find(({ long }) => {
    return long === 'presets'
  })!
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

function optionsNamedBy(
  presets: PresetsByLines,
  named: GivenOption,
  taking: ICommand,
  { isByDefault }: { isByDefault: boolean }
): GivenOption[] {
  const problem = namesProblem(named, Object.keys(presets.lines))
  if (problem) {
    throw new Error(problem)
  }
  return named.values.flatMap((name) => {
    const [taken, [hidden]] = partition(optionsOfPreset(presets, name), ({ option }) => {
      return !!findConfigurableCommand(option, taking)
    })
    if (hidden && !isByDefault) {
      throw new Error(
        `The preset ${name} cannot be used by "${defaultsKeyOf(taking)}": it holds --${hidden.option.long}, which is hidden from the config there.`
      )
    }
    return taken
  })
}
