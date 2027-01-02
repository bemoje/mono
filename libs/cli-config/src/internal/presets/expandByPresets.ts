import type { ParsedInput } from '@bemoje/cli/ParsedInput'
import type { ParsedOption } from '@bemoje/cli/ParsedOption'
import type { PresetsByLines } from './PresetsByLines'
import { defaultNamesError } from './defaultNamesError'
import { defaultOf } from '@bemoje/cli/defaultOf'
import { defaultsKeyOf } from '../../defaultsKeyOf'
import { isConfigurable } from '@bemoje/cli/isConfigurable'
import { isNamingPresets } from './isNamingPresets'
import { joinInputs } from './joinInputs'
import { presetNamesError } from './presetNamesError'
import { optionsOfPreset } from './optionsOfPreset'
import { partition } from 'es-toolkit/array/partition'
import { presetsOptionOf } from './presetsOptionOf'

/**
 * The options given, each that names presets followed by the options those hold, those of the default when none names
 * any. The arguments that the presets hold come after those given. A preset may hold an option that is hidden from the
 * config on the command: one that is given throws, and of one of the default, which no one typed, that option is left
 * out.
 */
export function expandByPresets(presets: PresetsByLines, input: ParsedInput): ParsedInput {
  const isByDefault = !input.options.some(isNamingPresets)
  const byDefault = isByDefault ? namedByDefault(presets) : []
  const expanded = [...byDefault, ...input.options].flatMap((entry) => {
    const itself = { options: [entry], args: [] }
    return isNamingPresets(entry) ? [itself, ...optionsNamedBy(presets, entry, { isByDefault })] : [itself]
  })
  return joinInputs([{ options: [], args: input.args }, ...expanded])
}

function namedByDefault({ command, lines }: PresetsByLines): ParsedOption[] {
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
  const message = defaultNamesError(naming, Object.keys(lines), other?.name)
  if (message) {
    throw new Error(message)
  }
  return [naming]
}

// what each of the presets named holds
function optionsNamedBy(
  presets: PresetsByLines,
  named: ParsedOption,
  { isByDefault }: { isByDefault: boolean }
): ParsedInput[] {
  const message = presetNamesError(named, Object.keys(presets.lines))
  if (message) {
    throw new Error(message)
  }
  return named.values.map((name) => {
    const { options, args } = optionsOfPreset(presets, name)
    const [configurable, [hidden]] = partition(options, ({ option }) => {
      return isConfigurable(option)
    })
    if (hidden && !isByDefault) {
      throw new Error(
        `The preset ${name} cannot be used by "${defaultsKeyOf(presets.command)}": it holds --${hidden.option.long}, which is hidden from the config there.`
      )
    }
    return { options: configurable, args }
  })
}
