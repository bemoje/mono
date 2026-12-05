import type { ImportGraph } from './ImportGraph'
import type { Task } from './Task'
import type { TaskFilesNow } from './TaskFilesNow'
import type { TaskRecordEntry } from './TaskRecordEntry'

/** What {@link decideTask} takes. */
export type DecideTaskInput = {
  readonly task: Task
  /** Its entry in the record; undefined when it has none. */
  readonly entry: TaskRecordEntry | undefined
  /** The hashes of its files as they are now: at its turn, never earlier. */
  readonly files: TaskFilesNow
  /** The globs of the run; empty when it is not narrowed. */
  readonly selection: readonly string[]
  readonly root: string
  /** The run ignores the record. */
  readonly isForced: boolean
  /** It is a teardown of a task in the run: never skipped. */
  readonly isTeardown?: boolean
  /** The run gives it arguments for its tool: that is not its check, and it is never skipped by the record. */
  readonly hasToolArgs?: boolean
  /** What the files of the repo import. Without it, a `'related'` task is decided as a `'whole'` one. */
  readonly importGraph?: ImportGraph
}
