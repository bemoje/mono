import type { DefaultToStringFormatter } from '../internal/DefaultToStringFormatter'
import type { ToStringFormatter } from '../internal/ToStringFormatter'
import type { UnformattedIndexSignature } from '../internal/UnformattedIndexSignature'

/**
 * The rows to write as a text table, the formatters of named columns and a default formatter.
 */
export interface FormatAsStringTableOptions<T extends UnformattedIndexSignature> {
  data: T[]
  stringFormatters: Array<ToStringFormatter<T>>
  defaultFormatter?: DefaultToStringFormatter<T>
}
