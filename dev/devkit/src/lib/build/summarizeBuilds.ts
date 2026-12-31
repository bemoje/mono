import type { BuildOutcome } from './BuildOutcome'
import type { WorkspaceTaskReport } from '../../repo/run/WorkspaceTaskReport'
import { formatRunSummary } from '../formatRunSummary'

/** The summary at the end of a build run: built, skipped by why, failed, each with the names. */
export function summarizeBuilds(reports: readonly WorkspaceTaskReport<BuildOutcome>[]): string[] {
  const names = (keep: (report: WorkspaceTaskReport<BuildOutcome>) => boolean) => {
    return reports.filter(keep).map((report) => {
      return report.workspace.name
    })
  }
  const outcome = (report: WorkspaceTaskReport<BuildOutcome>) => {
    return report.state === 'done' ? report.result : undefined
  }
  return formatRunSummary([
    [
      'built',
      names((report) => {
        return outcome(report)?.status === 'built'
      }),
    ],
    ...(['dist is current', 'private', 'version already on npm'] as const).map((reason): [string, string[]] => {
      return [
        `skipped, ${reason}`,
        names((report) => {
          const result = outcome(report)
          return result?.status === 'skipped' && result.reason === reason
        }),
      ]
    }),
    [
      'failed',
      names((report) => {
        return report.state === 'failed'
      }),
    ],
    [
      'not started',
      names((report) => {
        return report.state === 'not started'
      }),
    ],
  ])
}
