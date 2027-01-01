import type { GivenOption } from '@bemoje/cli/GivenOption'
import { namesProblem } from './namesProblem'

/** What is wrong with the names of presets that the default of `--presets` names, if any is no preset. */
export function defaultNamesProblem(named: GivenOption, names: readonly string[]): string | undefined {
  const problem = namesProblem(named, names)
  return problem && `The default of --presets cannot be read: ${problem}`
}
