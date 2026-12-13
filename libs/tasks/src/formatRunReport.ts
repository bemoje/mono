import type { RunReport } from './types/RunReport'
import type { TaskEndState } from './types/TaskEndState'
import { describeWrites } from './internal/describeWrites'

/** The order the states are shown in. */
const STATES: readonly TaskEndState[] = ['passed', 'skipped', 'failed', 'stopped', 'not run']

/**
 * The lines that sum up a run: the tasks of each state, in the order passed, skipped, failed, stopped, not run, with
 * the first line of why each failed; then what ran again in each later round and what the round before wrote, why
 * the run was ended or stopped, and what was left running. A refused run gives why instead.
 *
 * @example
 * ```
 * passed (2): prettier-check, platform-check
 * skipped (1): install
 * failed (1): eslint-check
 *   eslint-check: Command failed with exit code 1
 * stopped (3): typecheck, knip, test
 * ran again (2): prettier, eslint, after eslint-fix wrote src/a.ts and 1 more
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
  for (const { tasks, because } of report.reruns.filter(({ tasks }) => {
    return tasks.length > 0
  })) {
    lines.push(`ran again (${tasks.length}): ${tasks.join(', ')}, after ${describeWrites(because)}`)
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
  return lines
}
