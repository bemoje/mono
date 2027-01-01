import type { Option } from '@bemoje/cli/Option'
import { namesOptionOf } from './namesOptionOf'

/**
 * The options that the words of a preset are read by: none has arguments routed to it, as a preset cannot hold one
 * that is no option nor the value of one, and the names of presets are checked apart.
 */
export function lineOptionsOf(options: readonly Option[]): Option[] {
  const held = options
    .filter((option) => {
      return option.long !== 'presets'
    })
    .map((option) => {
      return { ...option, routeArgumentsHere: false }
    })
  return [...held, namesOptionOf([])]
}
