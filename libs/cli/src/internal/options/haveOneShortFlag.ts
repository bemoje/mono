import type { Option } from '../../types/Option'

/** Whether two options have the same short flag. An option without one shares it with no other. */
export function haveOneShortFlag(option: Option, other: Option): boolean {
  return option.short !== undefined && option.short === other.short
}
