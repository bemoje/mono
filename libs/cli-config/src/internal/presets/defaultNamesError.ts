import type { ParsedOption } from '@bemoje/cli/ParsedOption'
import { presetNamesError } from './presetNamesError'

/** What is wrong with the names of presets that the default of `--presets` names, if any is no preset. */
export function defaultNamesError(
  named: ParsedOption,
  names: readonly string[],
  /** the value source of the default, when it is not the config */
  source?: string
): string | undefined {
  const message = presetNamesError(named, names)
  return message && `The default of --presets ${source ? `from ${source} ` : ''}cannot be parsed: ${message}`
}
