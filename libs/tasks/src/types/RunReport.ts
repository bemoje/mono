import type { Plan } from './Plan'
import type { RunNote } from './RunNote'
import type { TaskRunReport } from './TaskRunReport'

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
