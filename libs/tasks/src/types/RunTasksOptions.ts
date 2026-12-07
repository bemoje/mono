import type { ImportGraph } from './ImportGraph'
import type { Plan } from './Plan'
import type { Task } from './Task'

/** What {@link runTasks} takes. */
export type RunTasksOptions = {
  /** The root of the run: the globs are from it. */
  readonly root: string
  /** The tasks named for the run. Every task they reach through `dependsOn` and `teardown` runs too. */
  readonly tasks: readonly Task[]
  /** Globs from the root that the run is narrowed to. Default: none, everything. */
  readonly selection?: readonly string[]
  /** Ignore the record. Default: false. */
  readonly isForced?: boolean
  /** A fixable task repairs instead of checking. Default: false. */
  readonly isFix?: boolean
  /**
   * More arguments for the tool of the one task named, which takes them (`takesToolArgs`): it always runs, and leaves
   * its record entry as it was. Default: none.
   */
  readonly toolArgs?: readonly string[]
  /** How many tasks run at once. Default: 4. */
  readonly concurrency?: number
  /** From the root, or absolute. Default: `defaultRecordFile`. */
  readonly recordFile?: string
  /** Left out of every task's files. Default: `defaultIgnore`. */
  readonly ignore?: readonly string[]
  /** Aborted to stop the run from outside (Ctrl+C). */
  readonly stopSignal?: AbortSignal
  /**
   * Gives what the files of the repo import: asked before the run is planned, and again before the next decision after
   * a task wrote files. Without it, a `'related'` task is run as a `'whole'` one.
   */
  readonly getImportGraph?: () => ImportGraph | Promise<ImportGraph>
  /**
   * Where the lines that tasks print go, and the two that the run prints for each task it runs: `started`, then
   * `passed in 1.5 s`, or on stderr `failed after 1.5 s` or `stopped after 1.5 s`. Default: `console.log` for
   * stdout, `console.error` for stderr.
   */
  readonly print?: (line: string, stream: 'stdout' | 'stderr') => void
  /**
   * What goes before each line that a task prints, given the task's name: to style it (colour the name). A space
   * follows it. Default: `[<task name>]:`.
   */
  readonly formatPrefix?: (name: string) => string
  /** Given the plan before any task starts, to show it. A refused plan is given too. */
  readonly onPlan?: (plan: Plan) => void | Promise<void>
  /** How long a task that is safe to kill is given to stop, when the run stops, before it is let go. Default: 3 s. */
  readonly stopGracePeriodMs?: number
}
