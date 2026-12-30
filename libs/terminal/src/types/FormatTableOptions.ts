import type { FormatTableColors } from './FormatTableColors'
import type { CellValue } from '../internal/CellValue'

/**
 * How a table is formatted for the terminal.
 */
export interface FormatTableOptions {
  /**
   * Whether to use colors in the output.
   * @default false
   */
  color?: boolean | Partial<FormatTableColors>

  /**
   * The string used to separate columns.
   * @default ' | '
   */
  columnSeparator?: string

  /**
   * The string used to separate the header row from the rest of the table.
   * @default '-'
   */
  headerRowSeparator?: string

  /**
   * An optional function that returns `true` if a row should be grayed out.
   */
  grayOutRow?: (row: (CellValue | CellValue[])[]) => boolean
}
