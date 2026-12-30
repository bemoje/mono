import type { ReportDefinition } from '@bemoje/devkit/src/lib/report/ReportDefinition'
import type { RepoState } from '@bemoje/devkit/src/lib/report/RepoState'
import type { StoredReport } from '@bemoje/devkit/src/lib/report/StoredReport'

/** The state of the repo, and when it was found, in milliseconds since the epoch. */
export type Looked = { readonly state: RepoState; readonly at: number }

/**
 * Whether a stored report is of another state of the repo than the one looked at. A slow one never is, nor one made
 * since the look: it is newer than what the look found.
 */
export function isReportStale(definition: ReportDefinition, stored: StoredReport, looked: Looked): boolean {
  if (definition.kind !== 'stored' || Date.parse(stored.madeAt) >= looked.at) {
    return false
  }
  const parts = ['tree', ...(definition.staleWith ?? [])] as const
  return parts.some((part) => {
    return stored[part] !== looked.state[part]
  })
}
