import type { RunReport } from './types/RunReport'
import type { TaskEndState } from './types/TaskEndState'

/** The order the states are shown in. */
const STATES: readonly TaskEndState[] = ['passed', 'skipped', 'failed', 'stopped', 'not run']

/**
 * The lines that sum up a run: the tasks of each state, in the order passed, skipped, failed, stopped, not run, with
 * the first line of why each failed; then why the run was ended or stopped, what was left running, and the notes. A
 * refused run gives why instead.
 *
 * @example
 * ```
 * passed (2): prettier-check, platform-check
 * skipped (1): install
 * failed (1): eslint-check
 *   eslint-check: Command failed with exit code 1
 * stopped (3): typecheck, knip, test
 * ```
 */
export function formatRunReport(report: RunReport): string[] {
  const { refusals } = report.plan
  if (refusals.length > 0) {
    return [
      'refused:',
      ...refusals.map((refusal) => {
        return `  ${refusal}`
      }),
    ]
  }
  const lines: string[] = []
  for (const state of STATES) {
    const tasks = report.tasks.filter((task) => {
      return task.state === state
    })
    if (tasks.length > 0) {
      lines.push(
        `${state} (${tasks.length}): ${tasks
          .map(({ name }) => {
            return name
          })
          .join(', ')}`
      )
    }
    if (state === 'failed') {
      for (const { name, reason } of tasks.filter((task) => {
        return task.reason !== undefined
      })) {
        lines.push(`  ${name}: ${reason!.split(/\r?\n/)[0]}`)
      }
    }
  }
  if (report.fatalReason !== undefined) {
    lines.push(`ended: ${report.fatalReason}`)
  }
  if (report.stopReason !== undefined) {
    lines.push(`stopped: ${report.stopReason}`)
  }
  if (report.leftRunning.length > 0) {
    lines.push(`left running (${report.leftRunning.length}): ${report.leftRunning.join(', ')}`)
  }
  for (const { reader, writer, file } of report.notes) {
    lines.push(
      `note: ${writer} wrote ${file} after ${reader} had read it, as declared: ${reader} sees the change at its next run`
    )
  }
  return lines
}
