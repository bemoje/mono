import type { FileHashes } from './FileHashes'
import type { ImportGraph } from './ImportGraph'
import type { Task } from './Task'
import type { TaskDecision } from './TaskDecision'
import type { TaskFilesNow } from './TaskFilesNow'
import type { TaskRecordEntry } from './TaskRecordEntry'

/** What {@link entryAfterPass} takes. */
export type EntryAfterPassInput = {
  readonly task: Task
  /** What the task was decided to do at its turn. */
  readonly decision: TaskDecision
  /** Its entry in the record before; undefined when it had none. */
  readonly previousEntry: TaskRecordEntry | undefined
  /** The hashes of its files seen at its turn: those its decision was made from. */
  readonly filesAtTurn: TaskFilesNow
  /** The hashes of its output files after the run, as its globs name them then. */
  readonly outputFileHashesAfterRun: FileHashes
  readonly passedAtMs: number
  /**
   * The import graph its decision was made with: for the closure of its config files, and of its input files for a
   * `'related'` task.
   */
  readonly importGraph?: ImportGraph
}
