import type { Option } from '../../types/Option'
import { negatingShortOf } from '../../negatingShortOf'

/** The letters that an option holds: its short flag, and the one that turns it off */
export function shortFlagsOf(option: Option): string[] {
  return [option.short, negatingShortOf(option)].filter((letter) => {
    return letter !== undefined
  })
}
