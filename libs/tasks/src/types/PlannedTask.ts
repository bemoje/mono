import type { PlanEdge } from './PlanEdge'
import type { Task } from './Task'
import type { TaskDecision } from './TaskDecision'

/** One task of a plan: why it is in the run, what it comes after, and what it would do now. */
export type PlannedTask = {
  readonly task: Task
  /** It was named for the run, not only reached through `dependsOn` or `teardown`. */
  readonly isNamed: boolean
  /** The tasks of the run that name it as their teardown: when there is one, it runs with the teardown rules. */
  readonly teardownOf: readonly string[]
  /** Every task it comes after, and why. */
  readonly runsAfter: readonly PlanEdge[]
  /** What it would do with the files as they are when the run is planned. A task after a writer may find more. */
  readonly decision: TaskDecision
}
