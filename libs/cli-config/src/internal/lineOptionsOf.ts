import type { Option } from '@bemoje/cli/Option'
import { namesOptionOf } from './namesOptionOf'

/**
 * The options that the words of a preset are read by: none takes a bare word, which a preset cannot hold, and the
 * names of presets are checked apart.
 */
export function lineOptionsOf(options: readonly Option[]): Option[] {
  const held = options
    .filter((option) => {
      return option.long !== 'presets'
    })
    .map((option) => {
      return { ...option, takesBareWords: false }
    })
  return [...held, namesOptionOf([])]
}
