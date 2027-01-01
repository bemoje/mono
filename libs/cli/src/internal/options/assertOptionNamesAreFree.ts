import type { Option } from '../../types/Option'
import { haveOneShortFlag } from './haveOneShortFlag'

/**
 * Throws for an option whose long name or short flag another one has. A built-in one does not count: it gives way to
 * one of the user.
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
