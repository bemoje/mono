import type { FileGlobs } from './FileGlobs'
import type { Granularity } from './Granularity'
import type { TaskContext } from './TaskContext'

/**
 * A task, as `defineTask` makes it: frozen, with its defaults filled in. Other tasks refer to it by value
 * (`dependsOn`, `teardown`, `after`).
 */
export type Task = {
  /** Unique in a run: the key of its record entry, and what the plan and the log show. */
  readonly name: string
  /** A shorter name, for a command line that has a command for the task. The runner does not read it. */
  readonly alias?: string
  /** One line, for a list of tasks and help. */
  readonly summary?: string
  /** What more there is to say, for the help of the task alone. Its lines are joined by a newline. */
  readonly description?: string
  /** The work. It fails by throwing. A task without it is a group: it passes when what it depends on passed. */
  readonly run?: (context: TaskContext) => void | Promise<void>
  /** Tasks that must have passed before it starts. */
  readonly dependsOn: readonly Task[]
  /** Tasks that always run after it, and after everything in the run that depends on it, however that ended. */
  readonly teardown: readonly Task[]
  /** Tasks it starts after, however they ended, when they are in the run: it does not bring them into it. */
  readonly after: readonly Task[]
  /** The files it works on. A task that declares none is never skipped. */
  readonly inputFiles?: FileGlobs
  /** The files that decide how it works: a change in one means everything is worked on again. */
  readonly configFiles?: FileGlobs
  /** The files it writes. A task that edits in place lists the files in both `inputFiles` and `outputFiles`. */
  readonly outputFiles?: FileGlobs
  readonly granularity: Granularity
  /** When the run stops, it need not be waited for. */
  readonly isSafeToKill: boolean
  /** Past it the task counts as failed. Also the limit on how long a stopping run waits for it. */
  readonly timeoutMs?: number
  /** Folders, from the root and inside it, removed before the run is planned, when this task is named for the run. */
  readonly emptyBeforeRun: readonly string[]
  /**
   * It can repair what it checks. In a run with fix on, it also writes `outputFiles` and starts after `after` of this,
   * and it is not safe to kill.
   */
  readonly fixable?: { readonly outputFiles?: FileGlobs; readonly after: readonly Task[] }
  /**
   * It starts a tool that can be given more arguments (`toolArgs` of the run). A run that gives them is not its check:
   * it always runs, and leaves its record entry as it was.
   */
  readonly takesToolArgs: boolean
}
