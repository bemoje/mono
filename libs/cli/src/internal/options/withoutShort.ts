import type { Option } from '../../types/Option'

/** A copy of an option that keeps only its long name */
export function withoutShort(option: Option): Option {
  return { ...option, short: undefined, flags: `--${option.long}` }
}
