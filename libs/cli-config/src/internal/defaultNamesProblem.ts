import type { GivenOption } from '@bemoje/cli/GivenOption'
import { namesProblem } from './namesProblem'

/** What is wrong with the names of presets that the default of `--presets` names, if any is no preset. */
export function defaultNamesProblem(
  named: GivenOption,
  names: readonly string[],
  /** the value source of the default, when it is not the config */
  source?: string
): string | undefined {
  const problem = namesProblem(named, names)
  return problem && `The default of --presets ${source ? `from ${source} ` : ''}cannot be read: ${problem}`
}
