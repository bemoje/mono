import type { SiteReport } from '../../../src/server/siteReports'

/** The mark of a report's state: its words, the colour of its pill, and its dot or ring. */
export type ReportMark = { readonly text: string; readonly tone: string; readonly mark: string }

/** The one state of a report worth a mark; none for one that is made and of the repo as it is. */
export function reportMarkOf(report: SiteReport): ReportMark | undefined {
  if (report.isBeingMade) {
    return { text: 'being made', tone: 'run', mark: 'ring pulse' }
  }
  if (report.isFailed) {
    return { text: 'failed', tone: 'err', mark: 'dot' }
  }
  if (report.isStale) {
    return { text: 'stale', tone: 'quiet', mark: 'ring' }
  }
  return report.isMissing ? { text: 'not made', tone: 'idle', mark: 'ring' } : undefined
}
