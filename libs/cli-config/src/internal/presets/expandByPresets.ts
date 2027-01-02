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
 * Adds what the presets hold to the options and arguments that the user typed. The options of a preset come right after
 * the option that names it, and its arguments come after the typed ones. When the user names no preset, the presets of
 * the default of `--presets` come first.
 *
 * @throws When a preset cannot be used, and when a typed preset holds an option that is hidden from the config on the
 * command. In a preset of the default, such an option is left out, because the user did not ask for the preset.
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
  // the default may also be set by the app itself or by a variable, and not by
  // the config
  const { value, sources } = defaultOf(option, command)
  // the value is a list: the schema of the config and the plugin for variables
  // make sure of that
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

// this gives what each named preset holds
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
