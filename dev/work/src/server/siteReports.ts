import type { ReportDefinition } from '@bemoje/devkit/src/lib/report/ReportDefinition'
import type { ReportRow } from '@bemoje/devkit/src/lib/report/ReportRow'

export type { ReportRow } from '@bemoje/devkit/src/lib/report/ReportRow'
export type { StoredReport } from '@bemoje/devkit/src/lib/report/StoredReport'

/** A report with its state; `GET /api/report?name=` gives what a stored one says. */
export type SiteReport = ReportDefinition & {
  /** Stored or slow, and not made yet. */
  readonly isMissing: boolean
  /** Made of another state of the repo than the last one looked at. */
  readonly isStale: boolean
  readonly isBeingMade: boolean
  /** Its making failed, or could not write it. */
  readonly isFailed: boolean
  readonly madeAt?: string
  readonly tookMs?: number
  /** Why the last making did not write it. */
  readonly unwritten?: string
}

/** `GET /api/reports`, and what `POST /api/reports/look` and `/make` answer: every report, in the order of the list. */
export type SiteReports = { readonly reports: readonly SiteReport[] }

/** `GET /api/reports/ask?name=&input=`: the rows of an asked report, and what it warned of. */
export type SiteAskedReport = { readonly rows: readonly ReportRow[]; readonly warning?: string }
