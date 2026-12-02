import type { Task } from '../task/Task'
import type { TaskDecision } from '../decide/TaskDecision'

/** Why one task of a plan runs after another. */
export type PlanEdge = {
  /** The task that comes first. */
  readonly before: string
  /** The task that comes after it. */
  readonly after: string
  /**
   * `'dependsOn'`: `after` depends on `before`. `'teardown'`: `after` is a teardown of `teardownOf`, and `before` is
   * that task or one in the run that depends on it. `'writesWhatItReads'`: `before` writes `file`, which `after` reads,
   * and nothing declared orders the two.
   */
  readonly kind: 'dependsOn' | 'teardown' | 'writesWhatItReads'
  /** For `'teardown'`: the task that names it as its teardown. */
  readonly teardownOf?: string
  /** For `'writesWhatItReads'`: a file that one writes and the other reads, found on disk. */
  readonly file?: string
}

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

/**
 * Something a plan tells beside its tasks. `'matchesNoFile'`: a glob of the `inputFiles` or `configFiles` of `task`
 * matches no file. Not a refusal: a task of the run may be about to write it, but it may be a typo.
 */
export type PlanNote = {
  readonly kind: 'matchesNoFile'
  readonly task: string
  readonly option: 'inputFiles' | 'configFiles'
  readonly glob: string
}

/** A run, worked out before it starts: the tasks in their order, or why it is refused. */
export type Plan = {
  /** The root of the run, absolute, with forward slashes. */
  readonly root: string
  /** The globs that the run is narrowed to; empty when it is not. */
  readonly selection: readonly string[]
  readonly isForced: boolean
  /** The run was given an import graph. Without one, a `'related'` task is decided as a `'whole'` one. */
  readonly hasImportGraph: boolean
  /** The folders, from the root, that the tasks named for the run empty before it. */
  readonly foldersToEmpty: readonly string[]
  /** Why the run cannot start. When there is one, `tasks` is empty. */
  readonly refusals: readonly string[]
  /** What the plan tells beside its tasks. */
  readonly notes: readonly PlanNote[]
  /** Every task of the run, in an order it may run in: none before what it comes after. */
  readonly tasks: readonly PlannedTask[]
}
