import type { Plan } from '../plan/Plan'

/** How a task of a run ended. */
export type TaskEndState = 'passed' | 'skipped' | 'failed' | 'stopped' | 'not run'

/** What became of one task of a run. */
export type TaskRunReport = {
  readonly name: string
  readonly state: TaskEndState
  /**
   * Why, when that is not plain: why it was skipped, not run or stopped, and for a failure the message of what it
   * threw (`took longer than 30 s` for one past its `timeoutMs`).
   */
  readonly reason?: string
  /** How long its last run took, in milliseconds. */
  readonly durationMs?: number
  /** What its `run` threw, when it failed or was stopped. */
  readonly thrownError?: unknown
  /** How many times it was invalidated and run again in this run. */
  readonly rerunCount: number
}

/**
 * Something a run tells beside what became of its tasks. `'readBeforeWritten'`: `writer` wrote `file`, which `reader`
 * had read before it in this run, as what is declared orders them; `reader` sees the change at its next run.
 */
export type RunNote = {
  readonly kind: 'readBeforeWritten'
  readonly reader: string
  readonly writer: string
  readonly file: string
}

/** The end of a run: its plan, what became of each task, and whether it passed. */
export type RunReport = {
  /** The plan it ran. When the plan was refused, its `refusals` say why, and no task ran. */
  readonly plan: Plan
  /** Every task passed or was skipped, and the run was not refused, ended or stopped. */
  readonly isPassed: boolean
  /** Every task of the plan, in its order. */
  readonly tasks: readonly TaskRunReport[]
  /** Why the run was ended when it could not go on (a task invalidated a second time, a task that does not stop). */
  readonly fatalReason?: string
  /** Why the run was stopped from outside, when it was. */
  readonly stopReason?: string
  /**
   * The tasks whose `run`, or whose decision (hashing its files, waiting for the import graph), had not ended when the
   * run did: those let go after their grace period or their `timeoutMs`. The caller may have to end the process.
   */
  readonly leftRunning: readonly string[]
  /** What the run tells beside what became of its tasks, in the order it happened. */
  readonly notes: readonly RunNote[]
}
