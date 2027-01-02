import type { Option } from '../../types/Option'
import { haveOneShortFlag } from './haveOneShortFlag'

/**
 * Checks that an option can be added next to `others`.
 *
 * @throws When one of `others` has the same long name or short flag. A built-in option does not count, because it gives
 * way to an option of the user.
 */
export function assertOptionNamesAreFree(option: Option, others: readonly Option[]): void {
  for (const other of others) {
    if (other.builtin) {
      continue
    }
    if (other.long === option.long) {
      throw new Error(`Option long name, --${option.long} already in use by: ${other.flags}`)
    }
    if (haveOneShortFlag(option, other)) {
      throw new Error(`Option short name, -${option.short} already in use by: ${other.flags}`)
    }
  }
}
