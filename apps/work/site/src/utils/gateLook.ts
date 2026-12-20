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
 * The lines under the dialog's heading, one a gate running, with how long it has; else the one that failed, and when.
 *
 * @param now - Milliseconds since the epoch.
 */
export function gateLines(gates: SiteGates, now: number): string[] {
  const failed = failedRun(gates)
  if (gates.running.length === 0) {
    return failed?.endedAt ? [`${runName(failed)} failed on ${whereOf(failed)}, ${ago(now, failed.endedAt)}`] : []
  }
  return gates.running.map((run) => {
    const age = timeText(now, run.startedAt, 'age')
    return `${runName(run)} runs on ${whereOf(run)}, ${age === 'now' ? 'just started' : `since ${age}`}`
  })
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
