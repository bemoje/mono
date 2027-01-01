import type { Option } from '../../types/Option'

/** Whether both options have a short flag, and it is the same. */
export function haveOneShortFlag(option: Option, other: Option): boolean {
  return option.short !== undefined && option.short === other.short
}
