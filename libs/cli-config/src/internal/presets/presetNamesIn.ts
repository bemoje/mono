import type { Option } from '@bemoje/cli/Option'
import { isNamingPresets } from './isNamingPresets'
import { parseOptions } from '@bemoje/cli/parseOptions'
import { splitWords } from '../../splitWords'

/**
 * Lists the names of the presets that a line names, also when something else in the line cannot be parsed. `options`
 * are the options that a preset of the command can have.
 */
export function presetNamesIn(line: string, options: readonly Option[]): string[] {
  return parseOptions(cutWords(line), options)
    .options.filter(isNamingPresets)
    .flatMap(({ values }) => {
      return values
    })
}

// a line with a quote that is not closed names no preset
function cutWords(line: string): string[] {
  try {
    return splitWords(line)
  } catch {
    return []
  }
}
