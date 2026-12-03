import type { ProgramResult } from '../types/ProgramResult'

/** What execa gives, of a run that started: the part of its result that `toProgramResult` reads. */
type ExecaRun = {
  exitCode?: number
  signal?: string
  stdout?: unknown
  stderr?: unknown
  all?: unknown
  failed: boolean
  isMaxBuffer: boolean
}

/**
 * The result of a run from what execa gives, or the error of execa when the program could not be run at all: it did
 * not start (no exit code and no signal), or it wrote more than can be kept.
 *
 * @throws {Error} The error of execa, when the program could not be run.
 */
export default function toProgramResult(
  run: ExecaRun,
  stopped: { canceled: boolean; timedOut: boolean }
): ProgramResult {
  if (run.isMaxBuffer || (run.failed && run.exitCode === undefined && run.signal === undefined)) {
    throw run
  }
  const text = (value: unknown) => (typeof value === 'string' ? value : '')
  return {
    exitCode: run.exitCode ?? 1,
    stdout: text(run.stdout),
    stderr: text(run.stderr),
    output: text(run.all),
    canceled: stopped.canceled,
    timedOut: stopped.timedOut,
    endedBySignal: run.signal,
  }
}
