import type { PublishOutcome } from './PublishOutcome'
import type { PublishPlan } from './PublishPlan'
import type { Workspace } from '../../repo/workspaces/Workspace'
import type { WorkspaceTaskReport } from '../../repo/run/WorkspaceTaskReport'
import { formatRunSummary } from '../formatRunSummary'

/**
 * The summary at the end of a publish run: published, published but not served by npm yet, already on npm, private,
 * failed, not started, each with the names; and when one is not served, that publishing again later is safe.
 *
 * @param run.plans - Of `planPublishing`, one for each selected workspace.
 * @param run.published - Of the workspaces whose plan is to publish: none when the run stopped before.
 * @param run.notStartedReason - Why none of those was started, when the run stopped before.
 */
export function summarizePublishing(run: {
  selected: readonly Workspace[]
  plans: readonly WorkspaceTaskReport<PublishPlan>[]
  published: readonly WorkspaceTaskReport<PublishOutcome>[]
  isDryRun: boolean
  notStartedReason?: string
}): string[] {
  const { selected, plans, published, isDryRun, notStartedReason } = run
  const names = (keep: (ws: Workspace) => boolean) => {
    return selected.filter(keep).map((ws) => {
      return ws.name
    })
  }
  const reportOf = <R>(reports: readonly WorkspaceTaskReport<R>[], ws: Workspace) => {
    return reports.find((report) => {
      return report.workspace === ws
    })
  }
  const planOf = (ws: Workspace) => {
    const report = reportOf(plans, ws)
    return report?.state === 'done' ? report.result : undefined
  }
  const isNotServed = (ws: Workspace) => {
    const report = reportOf(published, ws)
    return report?.state === 'failed' && report.result === 'not served'
  }
  const lines = formatRunSummary([
    [
      isDryRun ? 'published, dry run' : 'published',
      names((ws) => {
        return reportOf(published, ws)?.state === 'done'
      }),
    ],
    ['published, not served by npm yet', names(isNotServed)],
    [
      'already on npm',
      names((ws) => {
        return planOf(ws)?.status === 'already on npm'
      }),
    ],
    [
      'private',
      names((ws) => {
        return planOf(ws)?.status === 'private'
      }),
    ],
    [
      'failed',
      names((ws) => {
        return (
          reportOf(plans, ws)?.state === 'failed' ||
          (reportOf(published, ws)?.state === 'failed' && !isNotServed(ws))
        )
      }),
    ],
    [
      `not started${notStartedReason ? `, ${notStartedReason}` : ''}`,
      names((ws) => {
        return (
          planOf(ws)?.status === 'publish' &&
          (notStartedReason !== undefined || reportOf(published, ws)?.state === 'not started')
        )
      }),
    ],
  ])
  if (selected.some(isNotServed)) {
    lines.push('Running the publish again later is safe: a version npm serves by then is "already on npm".')
  }
  return lines
}
