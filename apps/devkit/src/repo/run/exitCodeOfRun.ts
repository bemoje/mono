import type { RunResult } from '@bemoje/run/RunResult'

/** The exit code that a run passes on to this process: 0 unless it failed, then its own, or 1 when it has none. */
export function exitCodeOfRun({ failed, exitCode }: Pick<RunResult, 'failed' | 'exitCode'>): number {
  if (!failed) {
    return 0
  }
  return exitCode === undefined || exitCode === 0 ? 1 : exitCode
}
