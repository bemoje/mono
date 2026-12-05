import type { PlanNote } from './PlanNote'
import type { PlannedTask } from './PlannedTask'

/** A run, worked out before it starts: the tasks in their order, or why it is refused. */
export type Plan = {
  /** The root of the run, absolute, with forward slashes. */
  readonly root: string
  /** The globs that the run is narrowed to; empty when it is not. */
  readonly selection: readonly string[]
  readonly isForced: boolean
  readonly isFix: boolean
  /** The arguments for the tool of the one task named; empty when none are given. */
  readonly toolArgs: readonly string[]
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
