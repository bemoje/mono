import type { TaskLog } from './TaskLog'

/** What a task's `run` is given. */
export type TaskContext = {
  /** The files to work on, from the root (absolute when outside it), with forward slashes. */
  readonly files: readonly string[]
  /**
   * `files` is every input file of the task: a tool may be run with no list of files, which avoids a command line that
   * is too long.
   */
  readonly isEverything: boolean
  /**
   * The input files that are new or changed since its last pass. For a `'related'` task: those of which the file or
   * something it imports changed.
   */
  readonly changedFiles: readonly string[]
  /** Input files of the last pass that are gone. Never among `files`. */
  readonly removedFiles: readonly string[]
  /** The globs that the run was narrowed to; empty when it was not. */
  readonly selection: readonly string[]
  /** The root of the run, absolute, with forward slashes. */
  readonly root: string
  /** The run has fix on and the task is fixable: it repairs instead of checking. */
  readonly isFix: boolean
  /** The run is forced, and this is its first round: a task that keeps a cache of its own may leave it out. */
  readonly isForced: boolean
  /** The arguments for its tool that the run gives it (`toolArgs`), after its own and before the paths; else empty. */
  readonly toolArgs: readonly string[]
  /** Aborted when the run stops, or the task takes longer than its `timeoutMs`. */
  readonly stopSignal: AbortSignal
  readonly log: TaskLog
}
