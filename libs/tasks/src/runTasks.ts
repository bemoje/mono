import type { RunReport } from './types/RunReport'
import type { RunTasksOptions } from './types/RunTasksOptions'
import { defaultRecordFile } from './defaultRecordFile'
import { foldersToEmptyOf } from './internal/foldersToEmptyOf'
import fs from 'fs-extra'
import { ignoreOfRun } from './internal/ignoreOfRun'
import { normalizeImportGraph } from './internal/normalizeImportGraph'
import { planRun } from './planRun'
import { readTaskRecord } from './readTaskRecord'
import { runHashCache } from './internal/runHashCache'
import { runRounds } from './internal/runRounds'
import { taskInMode } from './internal/taskInMode'
import { toolArgsRefusalsOf } from './internal/toolArgsRefusalsOf'
import upath from 'upath'

/**
 * Runs the tasks named, and every task they reach, each decided at its turn from the files as they are then.
 *
 * @remarks
 * The folders that the named tasks empty go first (none when the plan will be refused for them or the tool
 * arguments), then the run is planned (`planRun`), and `onPlan` is given the
 * plan. A refused plan runs nothing. Then the tasks run through `AsyncDependencyQueue`, at most `concurrency` at once:
 *
 * - Each is decided at its turn (`decideTask`), and given the files to work on. The record is written whole after every
 *   pass, and after a skip that drops removed files; a failure leaves the entry as it was. A group and a teardown leave
 *   none.
 * - With `isFix`, a fixable task is given `isFix`, to repair instead of checking, and it is not safe to kill.
 * - With `toolArgs`, the one task named is given them: it always runs, and leaves its entry as it was, pass or fail.
 * - A failure stops the run: nothing new starts but teardowns, what waits is not run. So does `stopSignal`. The stop
 *   signal of each task that runs is aborted. One that is safe to kill is let go after `stopGracePeriodMs`, any other is
 *   waited for, at most its `timeoutMs`. Past its `timeoutMs` a task has failed.
 * - A teardown runs after the task that names it and all that comes after that one, however they ended, also while the
 *   run stops; only when one of the tasks that name it started, and it is never skipped by the record.
 * - After a task passed, the tasks that read what it wrote and have passed, were skipped or run are run again on what
 *   changed, unless what is declared, or the order of two that each write what the other reads, puts them before it.
 *   One that would run again a second time ends the run.
 * - Those that this puts before it run again in a next round, at once, and what comes after them, each
 *   decided by the record; at most 3 such rounds, then the run is ended. So a run that passed leaves no task that has
 *   not seen the files as they are at its end.
 *
 * It resolves with the report, also when a task failed: it does not print by itself but through a task's log.
 */
export async function runTasks(options: RunTasksOptions): Promise<RunReport> {
  const root = upath.resolve(options.root)
  const { foldersToEmpty, refusals } = foldersToEmptyOf(options.tasks, root)
  if (refusals.length === 0 && toolArgsRefusalsOf(options.tasks, options.toolArgs ?? []).length === 0) {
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
    ...(options.isFix ? { isFix: options.isFix } : {}),
    ...(options.toolArgs ? { toolArgs: options.toolArgs } : {}),
    ignore,
    ...(importGraph ? { importGraph } : {}),
    recordFile,
    hashCache: hashes,
  })
  await options.onPlan?.(plan)
  if (plan.refusals.length > 0 || plan.tasks.length === 0) {
    return { plan, isPassed: plan.refusals.length === 0, tasks: [], leftRunning: [], reruns: [] }
  }

  // A file that a task of the run may write is never taken from the cache
  const writes = plan.tasks.map(({ task }) => {
    return taskInMode(task, plan.isFix).writesOf(root)
  })
  return runRounds({
    plan,
    record: readTaskRecord(recordFile),
    recordFile,
    ignore,
    concurrency: options.concurrency ?? 4,
    stopGracePeriodMs: options.stopGracePeriodMs ?? 3000,
    hashCache: runHashCache(hashes, (absolute) => {
      return writes.some((isWritten) => {
        return isWritten(absolute)
      })
    }),
    importGraph,
    getImportGraph: options.getImportGraph,
    stopSignal: options.stopSignal,
    print:
      options.print ??
      ((line, stream) => {
        return stream === 'stdout' ? console.log(line) : console.error(line)
      }),
    formatPrefix: options.formatPrefix,
    mayRun: undefined,
    lastSeen: undefined,
    isGraphStale: false,
  })
}
