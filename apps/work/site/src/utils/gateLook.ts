/**
 * What the site says of the gates (`siteGatesOf` of src/gates/gateRuns.ts): the mark of Watch gate log, its title, and
 * the line of the gate log dialog. A gate running pulses; else the newest ended, when it failed, is red. Pure.
 */
import type { SiteGateRun } from '../../../src/server/siteFacts'
import type { SiteGates } from '../../../src/server/siteFacts'
import { ago } from './times'
import { shortWorkOrTaskName } from './workNames'
import { timeText } from './times'

/** The classes of the mark: a running agent's pulsing dot, the red dot, or none. */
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
 * has; else the one that failed, and when. A run that started after the log shown was last written says it is not its.
 *
 * @param now - Milliseconds since the epoch.
 * @param logWrittenAt - When the log shown was last written, in milliseconds since the epoch; none while none is shown.
 */
export function gateLines(gates: SiteGates, now: number, logWrittenAt?: number): string[] {
  const failed = failedRun(gates)
  if (gates.running.length === 0) {
    if (!failed?.endedAt) {
      return []
    }
    const failedWhen = `${runName(failed)} failed on ${whereOf(failed)}, ${ago(now, failed.endedAt)}`
    return [`Last run: ${failedWhen}${notItsLog(failed, logWrittenAt)}`]
  }
  return gates.running.map((run) => {
    const age = timeText(now, run.startedAt, 'age')
    const since = age === 'now' ? 'just started' : `since ${age}`
    return `Running: ${runName(run)} on ${whereOf(run)}, ${since}${notItsLog(run, logWrittenAt)}`
  })
}

/** Says that the log shown is older than the run, so it is another run's. */
function notItsLog(run: SiteGateRun, logWrittenAt: number | undefined): string {
  const isOlder = logWrittenAt !== undefined && logWrittenAt < Date.parse(run.startedAt)
  return isOlder ? ". The log below is older: it is not this run's." : ''
}

function failedRun(gates: SiteGates): SiteGateRun | undefined {
  return gates.ended?.outcome === 'failed' ? gates.ended : undefined
}

function runName(run: SiteGateRun): string {
  return `yarn ${run.gate}`
}

/** Its branch, as `w-12` when it names a work or a task; its checkout on a detached HEAD. */
function whereOf(run: SiteGateRun): string {
  return run.branch ? shortWorkOrTaskName(run.branch) || run.branch : run.checkout
}
