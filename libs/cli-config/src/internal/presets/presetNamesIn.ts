import type { Option } from '@bemoje/cli/Option'
import { isNamingPresets } from './isNamingPresets'
import { readOptions } from '@bemoje/cli/readOptions'
import { splitWords } from '../../splitWords'

/** The presets that a line names, also one that cannot be read whole. `options` are those that a preset is read by. */
export function presetNamesIn(line: string, options: readonly Option[]): string[] {
  return readOptions(cutWords(line), options)
    .options.filter(isNamingPresets)
    .flatMap(({ values }) => {
      return values
    })
}

// a line that cannot be cut into words names nothing
function cutWords(line: string): string[] {
  try {
    return splitWords(line)
  } catch {
    return []
  }
}
