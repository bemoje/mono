import type { Plan } from './Plan'
import type { RerunRound } from './RerunRound'
import type { TaskRunReport } from './TaskRunReport'

/** The end of a run: its plan, what became of each task, and whether it passed. */
export type RunReport = {
  /** The plan it ran. When the plan was refused, its `refusals` say why, and no task ran. */
  readonly plan: Plan
  /** Every task passed or was skipped, and the run was not refused, ended or stopped. */
  readonly isPassed: boolean
  /** Every task of the plan, in its order, as its last round left it. */
  readonly tasks: readonly TaskRunReport[]
  /**
   * Why the run was ended when it could not go on: a task invalidated a second time, a task that does not stop, or
   * tasks still stale after the last round of running again.
   */
  readonly fatalReason?: string
  /** Why the run was stopped from outside, when it was. */
  readonly stopReason?: string
  /**
   * The tasks whose `run`, or whose decision (hashing its files, waiting for the import graph), had not ended when the
   * run did: those let go after their grace period or their `timeoutMs`. The caller may have to end the process.
   */
  readonly leftRunning: readonly string[]
  /** Each round after the first: what ran again in it, and why. */
  readonly reruns: readonly RerunRound[]
}
