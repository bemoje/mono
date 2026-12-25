import type { InvocationOutcome } from './execute'
import type { RunReport } from './execute'
import type { TaskInvocation } from './plan'
import type { TaskReport } from '@bemoje/queue'
/** What a run says while it goes and at its end (design 9.3): a line per invocation that ended, and the summary. */
import { formatDuration } from './duration'

/** What was thrown, in one line. */
export function describeThrown(thrown: unknown): string {
  if (thrown instanceof Error) {
    return `${thrown.name}: ${thrown.message}`
  }
  if (typeof thrown === 'object' && thrown !== null && 'message' in thrown && typeof thrown.message === 'string') {
    return thrown.message
  }
  return String(thrown)
}

/** The line said when an invocation starts or ends, or undefined for a change not worth a line. */
export function formatProgressLine(invocation: TaskInvocation, report: Readonly<TaskReport>): string | undefined {
  switch (report.state) {
    case 'running': {
      return `> ${invocation.displayName}${report.reason ? ` (${report.reason})` : ''}`
    }
    case 'passed': {
      return `  ${invocation.displayName}: passed${report.durationMs === undefined ? '' : ` (${formatDuration(report.durationMs)})`}`
    }
    case 'failed': {
      return `  ${invocation.displayName}: failed: ${describeThrown(report.thrownError)}`
    }
    case 'skipped': {
      return `  ${invocation.displayName}: skipped: ${report.reason ?? ''}`
    }
    case 'stopped': {
      return `  ${invocation.displayName}: stopped${report.reason ? `: ${report.reason}` : ''}`
    }
    case 'waiting': {
      return report.rerunCount ? `  ${invocation.displayName}: invalidated: ${report.reason ?? ''}` : undefined
    }
    default: {
      return undefined
    }
  }
}

/** The summary: each invocation passed, failed, skipped, stopped or not run, how long, and why when it did not pass. */
export function formatSummary(report: RunReport): string {
  const rows = report.outcomes.map((outcome: InvocationOutcome) => {
    const reason =
      outcome.state === 'failed'
        ? describeThrown(outcome.thrownError)
        : outcome.state === 'passed'
          ? outcome.rerunCount
            ? 'invalidated and run again once'
            : ''
          : (outcome.reason ?? '')
    const hasDuration =
      outcome.durationMs !== undefined &&
      (outcome.state === 'passed' || outcome.state === 'failed' || outcome.state === 'stopped')
    return [
      outcome.invocation.displayName,
      outcome.state,
      hasDuration && outcome.durationMs !== undefined ? formatDuration(outcome.durationMs) : '',
      reason,
    ]
  })
  const widths = [0, 1, 2].map((column) => Math.max(...rows.map((row) => (row[column] ?? '').length)))
  const lines = rows.map((row) =>
    `  ${(row[0] ?? '').padEnd(widths[0] ?? 0)}  ${(row[1] ?? '').padEnd(widths[1] ?? 0)}  ${(row[2] ?? '').padStart(widths[2] ?? 0)}  ${row[3] ?? ''}`.trimEnd()
  )
  const fatalReasonLines = report.fatalReason ? [`the run was ended: ${report.fatalReason}`] : []
  return ['summary', ...lines, ...fatalReasonLines].join('\n')
}
