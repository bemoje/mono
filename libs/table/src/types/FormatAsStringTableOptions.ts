import type { DefaultToStringFormatter } from '../internal/StringFormatterTypes'
import type { ToStringFormatter } from '../internal/StringFormatterTypes'
import type { UnformattedIndexSignature } from '../internal/StringFormatterTypes'

/**
 * Options of formatAsStringTable: the rows, the formatters of named columns and a default formatter.
 */
export interface FormatAsStringTableOptions<T extends UnformattedIndexSignature> {
  data: T[]
  stringFormatters: Array<ToStringFormatter<T>>
  defaultFormatter?: DefaultToStringFormatter<T>
}
