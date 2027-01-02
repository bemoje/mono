import type { PresetsByLines } from './PresetsByLines'
import { presetNamesIn } from './presetNamesIn'
import { presetOptionsOf } from './presetOptionsOf'

/**
 * Lists the presets that come with the presets of the given `names`: these presets, the presets that they name, and so
 * on. A preset that does not exist is in the list too.
 */
export function namedThrough({ command, lines }: PresetsByLines, names: readonly string[]): ReadonlySet<string> {
  const options = presetOptionsOf(command)
  const named = new Set(names)
  // the loop also visits the names that it adds to the set
  for (const name of named) {
    for (const next of Object.hasOwn(lines, name) ? presetNamesIn(lines[name], options) : []) {
      named.add(next)
    }
  }
  return named
}
