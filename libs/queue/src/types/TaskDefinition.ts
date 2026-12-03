import type { Decision } from './Decision'
import type { RunControl } from './RunControl'
import type { StopMode } from './StopMode'

/**
 * The other names: with names known to the compiler a task cannot depend on itself; with any string, the queue refuses
 * it.
 */
type ExcludeSelf<TaskNames extends string, T extends string> = string extends TaskNames
  ? TaskNames
  : Exclude<TaskNames, T>

/** One task of the queue: what it waits for, its work, and how it is decided, ordered and stopped. */
export type TaskDefinition<TaskNames extends string, T extends string> = {
  /** Must have passed (or been skipped) before this one starts; when one fails, this one is not run. */
  dependencies: readonly NoInfer<ExcludeSelf<TaskNames, T>>[]
  /** Must have ended, whatever the outcome, before this one starts. */
  runsAfterEndOf?: readonly NoInfer<ExcludeSelf<TaskNames, T>>[]
  /** The work. What it returns is the node's result; what it throws, its failure. */
  run: (control: RunControl) => unknown
  /** Asked when its turn comes, unless the node was invalidated: whether it runs or is skipped. */
  decideAtTurn?: () => Decision | Promise<Decision>
  /** Among nodes ready at the same time, the higher runs first; the same, the one defined first. */
  priority?: number
  /** How it may be stopped while it runs. Default: `wait`. */
  stopMode?: StopMode
  /** Starts also while the queue is stopping (a failure, a stop asked): the place for cleanup. */
  runsEvenAfterFailure?: boolean
}
