import type { RepoState } from './RepoState'
import type { ReportContent } from './ReportContent'

/** The file of a stored report: what it says, or why it failed. The state is taken once for a run. */
export type StoredReport = RepoState & {
  readonly name: string
  readonly title: string
  /** ISO, UTC: when its making began. */
  readonly madeAt: string
  readonly tookMs: number
} & (ReportContent | { readonly error: string })
