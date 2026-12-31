import type { SiteGateRun } from '../../../src/server/siteFacts'
import type { SiteGates } from '../../../src/server/siteFacts'
import { ago } from './times'
import { shortWorkOrTaskName } from './workNames'
import { timeText } from './times'

/**
 * The classes of the mark: a pulsing dot while a gate runs, else a red dot when the newest ended one failed, or
 * none.
 */
export function gateMark(gates: SiteGates): string {
  if (gates.running.length > 0) {
    return 'dot c-run pulse'
  }
  return failedRun(gates) ? 'dot c-err' : ''
}

/** Each gate running and where; else the one that failed; empty with no mark. */
export function gateTitle(gates: SiteGates): string {
  const failed = failedRun(gates)
  if (gates.running.length === 0) {
    return failed ? `${runName(failed)} failed on ${whereOf(failed)}` : ''
  }
  return gates.running
    .map((run) => {
      return `${runName(run)} runs on ${whereOf(run)}`
    })
    .join('; ')
}

/**
 * The lines under the dialog's heading, of the gates and not of the log it shows: one a gate running, with how long it
 * has; else the one that failed, and when.
 */
export function gateLines(
  gates: SiteGates,
  /** Milliseconds since the epoch. */
  now: number
): string[] {
  const failed = failedRun(gates)
  if (gates.running.length === 0) {
    return failed?.endedAt
      ? [`Last run: ${runName(failed)} failed on ${whereOf(failed)}, ${ago(now, failed.endedAt)}`]
      : []
  }
  return gates.running.map((run) => {
    const age = timeText(now, run.startedAt, 'age')
    const since = age === 'now' ? 'just started' : `since ${age}`
    return `Running: ${runName(run)} on ${whereOf(run)}, ${since}`
  })
}

function failedRun(gates: SiteGates): SiteGateRun | undefined {
  return gates.ended?.outcome === 'failed' ? gates.ended : undefined
}

function runName(run: SiteGateRun): string {
  return `yarn ${run.gate}`
}

// Its branch, as `w-12` when it names a work or a task; its checkout on a
// detached HEAD.
function whereOf(run: SiteGateRun): string {
  return run.branch ? shortWorkOrTaskName(run.branch) || run.branch : run.checkout
}
