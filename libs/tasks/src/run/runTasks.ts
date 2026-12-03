import type { ImportGraph } from '../files/ImportGraph'
import type { Plan } from '../plan/Plan'
import type { RunReport } from './RunReport'
import type { Task } from '../task/Task'
import TaskRun from '../internal/TaskRun'
import { defaultRecordFile } from '../record/defaultRecordFile'
import foldersToEmptyOf from '../internal/foldersToEmptyOf'
import fs from 'fs-extra'
import globMatcher from '../internal/globMatcher'
import ignoreOfRun from '../internal/ignoreOfRun'
import normalizeImportGraph from '../internal/normalizeImportGraph'
import { planRun } from '../plan/planRun'
import { readTaskRecord } from '../record/readTaskRecord'
import resolveGlobs from '../internal/resolveGlobs'
import runHashCache from '../internal/runHashCache'
import upath from 'upath'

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
  /** Where the lines that tasks print go. Default: `console.log` for stdout, `console.error` for stderr. */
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

/**
 * Runs the tasks named, and every task they reach, each decided at its turn from the files as they are then.
 *
 * @remarks
 * The folders that the named tasks empty go first, then the run is planned (`planRun`), and `onPlan` is given the
 * plan. A refused plan runs nothing. Then the tasks run through `AsyncDependencyQueue`, at most `concurrency` at once:
 *
 * - Each is decided at its turn (`decideTask`), and given the files to work on. The record is written whole after every
 *   pass, and after a skip that drops removed files; a failure leaves the entry as it was. A group and a teardown leave
 *   none.
 * - A failure stops the run: nothing new starts but teardowns, what waits is not run. So does `stopSignal`. The stop
 *   signal of each task that runs is aborted. One that is safe to kill is let go after `stopGracePeriodMs`, any other is
 *   waited for, at most its `timeoutMs`. Past its `timeoutMs` a task has failed.
 * - A teardown runs after the task that names it and all that comes after that one, however they ended, also while the
 *   run stops; only when one of the tasks that name it started, and it is never skipped by the record.
 * - After a task passed, the tasks that read what it wrote and have passed, were skipped or run are run again on what
 *   changed, unless what is declared puts them before it. One that would run again a second time ends the run.
 *
 * It resolves with the report, also when a task failed: it does not print by itself but through a task's log.
 */
export async function runTasks(options: RunTasksOptions): Promise<RunReport> {
  const root = upath.resolve(options.root)
  const { foldersToEmpty, refusals } = foldersToEmptyOf(options.tasks, root)
  if (refusals.length === 0) {
    for (const folder of foldersToEmpty) {
      fs.removeSync(upath.join(root, folder))
    }
  }
  const given = await options.getImportGraph?.()
  const importGraph = given && normalizeImportGraph(given, root)
  const hashes = new Map<string, Promise<string | undefined>>()
  const recordFile = upath.resolve(root, options.recordFile ?? defaultRecordFile)
  const ignore = ignoreOfRun(options.ignore, recordFile, root)
  const plan = await planRun({
    root,
    tasks: options.tasks,
    ...(options.selection ? { selection: options.selection } : {}),
    ...(options.isForced ? { isForced: options.isForced } : {}),
    ignore,
    ...(importGraph ? { importGraph } : {}),
    recordFile,
    hashCache: hashes,
  })
  await options.onPlan?.(plan)
  if (plan.refusals.length > 0 || plan.tasks.length === 0) {
    return { plan, isPassed: plan.refusals.length === 0, tasks: [], leftRunning: [], notes: [] }
  }

  // A file that a task of the run may write is never taken from the cache
  const writes = plan.tasks.map(({ task }) => globMatcher(resolveGlobs(task, 'outputFiles', root) ?? [], root))
  return new TaskRun({
    plan,
    record: readTaskRecord(recordFile),
    recordFile,
    ignore,
    concurrency: options.concurrency ?? 4,
    stopGracePeriodMs: options.stopGracePeriodMs ?? 3000,
    hashCache: runHashCache(hashes, (absolute) => writes.some((isWritten) => isWritten(absolute))),
    importGraph,
    getImportGraph: options.getImportGraph,
    stopSignal: options.stopSignal,
    print: options.print ?? ((line, stream) => (stream === 'stdout' ? console.log(line) : console.error(line))),
    formatPrefix: options.formatPrefix,
  }).run()
}
