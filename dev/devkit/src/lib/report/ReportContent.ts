import type { ReportRow } from './ReportRow'

/** What a report says. A list in one cell is joined by a space, and a path is from the root. */
export type ReportContent = {
  readonly rows: readonly ReportRow[]
  /** One line that no row says, shown above the table. */
  readonly note?: string
}
