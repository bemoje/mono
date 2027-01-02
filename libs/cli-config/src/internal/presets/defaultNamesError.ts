import type { ParsedOption } from '@bemoje/cli/ParsedOption'
import { presetNamesError } from './presetNamesError'

/**
 * Says what is wrong with the default of `--presets`, when it names a preset that does not exist. It is undefined when
 * every name is a preset.
 */
export function defaultNamesError(
  named: ParsedOption,
  names: readonly string[],
  /** The name of the value source that the default is from. It is left out for the config. */
  source?: string
): string | undefined {
  const message = presetNamesError(named, names)
  return message && `The default of --presets ${source ? `from ${source} ` : ''}cannot be parsed: ${message}`
}
