/**
 * How the result of a task depends on its input files: `'file'`, on each file alone (it works on the changed files
 * only); `'related'`, on each file and what it imports, directly or through others (it works on the input files of
 * which the file or something it imports changed, found with the import graph the run is given; without one it is as
 * `'whole'`); `'whole'`, on all of them (any change means all of it).
 */
export type Granularity = 'file' | 'related' | 'whole'

/** What a function of {@link FileGlobs} is given. Part of the design leaves room for more (a workspace). */
export type GlobScope = {
  /** The root of the run, absolute, with forward slashes. */
  readonly root: string
}

/**
 * Files of a task: globs from the root, or a function of the scope that gives them. A leading `!` excludes. A glob
 * may be absolute, for files outside the root. A glob without wildcards that names a folder names everything in it
 * (`src` is `src/**`). Where the file system finds a path whatever its case, so do the globs.
 */
export type FileGlobs = readonly string[] | ((scope: GlobScope) => readonly string[])

/** Prints for one task of a run: each line with `[<task name>]:` in front. */
export type TaskLog = {
  readonly log: (message: string) => void
  readonly error: (message: string) => void
  /** A line that a child process wrote, to the stream it wrote it to. */
  readonly line: (line: string, stream: 'stdout' | 'stderr') => void
}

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
  /** Aborted when the run stops, or the task takes longer than its `timeoutMs`. */
  readonly stopSignal: AbortSignal
  readonly log: TaskLog
}

/**
 * A task, as `defineTask` makes it: frozen, with its defaults filled in. Other tasks refer to it by value
 * (`dependsOn`, `teardown`).
 */
export type Task = {
  /** Unique in a run: the key of its record entry, and what the plan and the log show. */
  readonly name: string
  /** One line, for the plan and help. */
  readonly description?: string
  /** The work. It fails by throwing. A task without it is a group: it passes when what it depends on passed. */
  readonly run?: (context: TaskContext) => void | Promise<void>
  /** Tasks that must have passed before it starts. */
  readonly dependsOn: readonly Task[]
  /** Tasks that always run after it, and after everything in the run that depends on it, however that ended. */
  readonly teardown: readonly Task[]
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
}
