import type { HashCache } from './HashCache'
import type { ImportGraph } from './ImportGraph'
import type { Task } from './Task'

/** What {@link planRun} takes. */
export type PlanRunOptions = {
  /** The root of the run: the globs are from it. */
  readonly root: string
  /** The tasks named for the run. Every task they reach through `dependsOn` and `teardown` is in it too. */
  readonly tasks: readonly Task[]
  /** Globs from the root that the run is narrowed to. Default: none, everything. */
  readonly selection?: readonly string[]
  /** Ignore the record. Default: false. */
  readonly isForced?: boolean
  /** A fixable task repairs instead of checking. Default: false. */
  readonly isFix?: boolean
  /** More arguments for the tool of the one task named, which takes them: it always runs. Default: none. */
  readonly toolArgs?: readonly string[]
  /** Left out of every task's files. Default: `defaultIgnore`. */
  readonly ignore?: readonly string[]
  /** From the root, or absolute. Default: {@link defaultRecordFile}. */
  readonly recordFile?: string
  /** What the files of the repo import. Without it, a `'related'` task is decided as a `'whole'` one. */
  readonly importGraph?: ImportGraph
  /** Hashes kept between calls, by absolute path. Default: a cache of this plan alone. */
  readonly hashCache?: HashCache
}
