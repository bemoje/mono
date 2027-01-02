import type { PresetsByLines } from './PresetsByLines'
import { presetNamesIn } from './presetNamesIn'
import { presetOptionsOf } from './presetOptionsOf'

/** The names, and all that the lines of their presets name, and so on. */
export function namedThrough({ command, lines }: PresetsByLines, names: readonly string[]): ReadonlySet<string> {
  const options = presetOptionsOf(command)
  const named = new Set(names)
  // a set is also iterated over what is added to it on the way
  for (const name of named) {
    for (const next of Object.hasOwn(lines, name) ? presetNamesIn(lines[name], options) : []) {
      named.add(next)
    }
  }
  return named
}
