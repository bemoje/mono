import type { Option } from '../../types/Option'

/** Copies an option without its short flag. */
export function withoutShort(option: Option): Option {
  return { ...option, short: undefined, flags: `--${option.long}` }
}
