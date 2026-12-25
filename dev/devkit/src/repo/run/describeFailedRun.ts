import type { RunResult } from '@bemoje/run/RunResult'

type FailedRun = Pick<RunResult, 'isCanceled' | 'timedOut' | 'exitCode' | 'signal'> & { shortMessage?: string }

/** How a run that failed ended, as words after its command: `failed with exit code 2`, `was stopped`. */
export function describeFailedRun({ isCanceled, timedOut, exitCode, signal, shortMessage }: FailedRun): string {
  if (isCanceled) {
    return 'was stopped'
  }
  if (timedOut) {
    return 'timed out'
  }
  if (exitCode !== undefined) {
    return `failed with exit code ${exitCode}`
  }
  // Not started (`shortMessage` says why), or ended by a signal
  return signal ? `was ended by ${signal}` : `failed: ${shortMessage}`
}
