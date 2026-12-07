import type { FileGlobs } from './FileGlobs'
import type { Granularity } from './Granularity'
import type { Task } from './Task'
import type { TaskContext } from './TaskContext'

/** What {@link defineTask} takes. Each option is described on {@link Task}. */
export type TaskOptions = {
  readonly name: string
  readonly alias?: string
  readonly summary?: string
  /** One line, or the lines. */
  readonly description?: string | readonly string[]
  readonly run?: (context: TaskContext) => void | Promise<void>
  readonly dependsOn?: readonly Task[]
  readonly teardown?: readonly Task[]
  readonly after?: readonly Task[]
  readonly inputFiles?: FileGlobs
  readonly configFiles?: FileGlobs
  readonly outputFiles?: FileGlobs
  /** Default: `'whole'`. */
  readonly granularity?: Granularity
  /** Default: false. */
  readonly isSafeToKill?: boolean
  readonly timeoutMs?: number
  readonly emptyBeforeRun?: readonly string[]
  readonly fixable?: { readonly outputFiles?: FileGlobs; readonly after?: readonly Task[] }
  /** Default: false. */
  readonly takesToolArgs?: boolean
}
