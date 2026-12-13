import { AsyncDependencyQueue } from '@bemoje/queue/AsyncDependencyQueue'
import type { Decision } from '@bemoje/queue/Decision'
import type { ImportGraph } from '../types/ImportGraph'
import type { Plan } from '../types/Plan'
import type { PlannedTask } from '../types/PlannedTask'
import type { PrintLine } from './createTaskLog'
import type { RunControl } from '@bemoje/queue/RunControl'
import type { RunHashCache } from './runHashCache'
import type { RunNote } from '../types/RunNote'
import type { RunReport } from '../types/RunReport'
import type { StoredTaskDefinition } from '@bemoje/queue/StoredTaskDefinition'
import type { TaskDecision } from '../types/TaskDecision'
import type { TaskEndState } from '../types/TaskEndState'
import type { TaskFilesNow } from '../types/TaskFilesNow'
import type { TaskRecord } from '../types/TaskRecord'
import type { TaskRecordEntry } from '../types/TaskRecordEntry'
import type { TaskReport } from '@bemoje/queue/TaskReport'
import { createTaskLog } from './createTaskLog'
import { decideTask } from '../decideTask'
import { entryAfterPass } from '../entryAfterPass'
import { formatDuration } from './formatDuration'
import { globMatcher } from './globMatcher'
import { hashOf } from './hashOf'
import { hashTaskFiles } from '../hashTaskFiles'
import { normalizeImportGraph } from './normalizeImportGraph'
import { reachable } from './reachable'
import { resolveGlobs } from './resolveGlobs'
import { runHandler } from './runHandler'
import { taskInMode } from './taskInMode'
import { writeTaskRecord } from '../writeTaskRecord'

/** What a run is made with, its options resolved. */
export type TaskRunOptions = {
  readonly plan: Plan
  readonly record: TaskRecord
  /** Absolute. */
  readonly recordFile: string
  readonly ignore: readonly string[]
  readonly concurrency: number
  readonly stopGracePeriodMs: number
  readonly hashCache: RunHashCache
  readonly importGraph: ImportGraph | undefined
  readonly getImportGraph: (() => ImportGraph | Promise<ImportGraph>) | undefined
  readonly stopSignal: AbortSignal | undefined
  readonly print: PrintLine
  readonly formatPrefix: ((name: string) => string) | undefined
  /** The tasks this round may run; the others are skipped at their turn, undecided. Undefined: all of them. */
  readonly mayRun: ReadonlySet<string> | undefined
  /** What each task read at its last turn in the round before; undefined in the first. */
  readonly lastSeen: ReadonlyMap<string, TaskFilesNow> | undefined
  /** A task wrote files since the import graph was last asked for. */
  readonly isGraphStale: boolean
}

/** What one round of a run reports: the report of a run without its later rounds, with what it noted. */
export type RoundReport = Omit<RunReport, 'reruns'> & {
  /** Each file written in the round after a task that what is declared puts before its writer had read it. */
  readonly notes: readonly RunNote[]
}

/** What a round leaves for the next. */
export type RoundCarry = Pick<TaskRunOptions, 'record' | 'importGraph' | 'isGraphStale' | 'lastSeen'>

/** What a task was decided to do at its turn, with the files it was decided from. */
type Decided = {
  readonly decision: TaskDecision
  readonly files: TaskFilesNow
  /** It runs as a teardown: never skipped by the record, and it leaves no entry. */
  readonly isTeardown: boolean
  readonly importGraph: ImportGraph | undefined
}

const NO_FILES: TaskFilesNow = { inputFileHashes: {}, configFileHashes: {}, outputFileHashes: {} }
const STOP_FROM_OUTSIDE = 'it was asked to stop'
const NOT_STALE = 'nothing it read was rewritten after its turn'

/**
 * One round of a run of a plan, through the queue: each task decided at its turn, run, recorded, and its readers run
 * again.
 */
export class TaskRun {
  private readonly queue: AsyncDependencyQueue<string>
  private readonly plannedOf: Map<string, PlannedTask>
  /** For each task, the tasks that what is declared puts before it, directly or through others. */
  private readonly declaredBefore: Map<string, Set<string>>
  /** The tasks that some task depends on. */
  private readonly dependencies: Set<string>
  private record: TaskRecord
  private importGraph: ImportGraph | undefined
  private isGraphStale: boolean
  private graphFetch: Promise<void> | undefined
  /** The tasks whose run has started (a group's too), not those skipped. */
  private readonly started = new Set<string>()
  private isStopping = false
  private stopReason: string | undefined
  /** What `decideAtTurn` decided, for the run that follows it. */
  private readonly decided = new Map<string, Decided>()
  /** What each task read at its last turn: the files it was decided from. */
  private readonly lastSeen: Map<string, TaskFilesNow>
  /** How many runs and decisions of each task have not ended. */
  private readonly unsettled = new Map<string, number>()
  private readonly notes: RunNote[] = []

  constructor(private readonly options: TaskRunOptions) {
    const { plan } = options
    this.record = options.record
    this.importGraph = options.importGraph
    this.isGraphStale = options.isGraphStale
    this.plannedOf = new Map(
      plan.tasks.map((planned) => {
        return [planned.task.name, planned]
      })
    )
    this.lastSeen = new Map(
      plan.tasks.map(({ task: { name } }) => {
        return [name, options.lastSeen?.get(name) ?? NO_FILES]
      })
    )
    const declaredEdgesOf = (name: string) => {
      return this.plannedOf
        .get(name)!
        .runsAfter.filter(({ kind }) => {
          return kind !== 'writesWhatItReads'
        })
        .map(({ before }) => {
          return before
        })
    }
    this.declaredBefore = new Map(
      plan.tasks.map(({ task: { name } }) => {
        return [name, reachable(declaredEdgesOf(name), declaredEdgesOf)]
      })
    )
    this.dependencies = new Set(
      plan.tasks.flatMap(({ runsAfter }) => {
        return runsAfter
          .filter(({ kind }) => {
            return kind === 'dependsOn'
          })
          .map(({ before }) => {
            return before
          })
      })
    )
    this.queue = new AsyncDependencyQueue<string>({
      concurrency: options.concurrency,
      stopGracePeriodMs: options.stopGracePeriodMs,
      // A run that was ended is let go at once (`runHandler`); only a task that still decides is waited for this long
      killGracePeriodMs: options.stopGracePeriodMs,
      taskDefinitions: Object.fromEntries(
        plan.tasks.map((planned) => {
          return [planned.task.name, this.definitionOf(planned)]
        })
      ),
      onStateChange: (name, report) => {
        return this.onStateChange(name, report)
      },
    })
  }

  /** Runs the plan, and resolves with the report: never rejects because a task failed. */
  async run(): Promise<RoundReport> {
    const { stopSignal } = this.options
    const stopFromOutside = () => {
      this.stopReason = STOP_FROM_OUTSIDE
      this.isStopping = true
      this.queue.stop(STOP_FROM_OUTSIDE)
    }
    if (stopSignal?.aborted) {
      stopFromOutside()
    }
    stopSignal?.addEventListener('abort', stopFromOutside)
    try {
      const report = await this.queue.run()
      const tasks = this.options.plan.tasks.map(({ task: { name } }) => {
        return taskReportOf(name, report.taskReports.get(name)!)
      })
      return {
        plan: this.options.plan,
        isPassed:
          report.fatalReason === undefined &&
          this.stopReason === undefined &&
          tasks.every(({ state }) => {
            return state === 'passed' || state === 'skipped'
          }),
        tasks,
        ...(report.fatalReason === undefined ? {} : { fatalReason: report.fatalReason }),
        ...(this.stopReason === undefined ? {} : { stopReason: this.stopReason }),
        leftRunning: [...this.unsettled]
          .filter(([, count]) => {
            return count > 0
          })
          .map(([name]) => {
            return name
          }),
        notes: this.notes,
      }
    } finally {
      stopSignal?.removeEventListener('abort', stopFromOutside)
    }
  }

  /** What the round leaves for the next, once it has run. */
  carry(): RoundCarry {
    return {
      record: this.record,
      importGraph: this.importGraph,
      isGraphStale: this.isGraphStale,
      lastSeen: this.lastSeen,
    }
  }

  /** How the queue holds a task: what it waits for, how it is stopped, decided and run. */
  private definitionOf({ task, runsAfter, teardownOf }: PlannedTask): StoredTaskDefinition<string> {
    const isTeardown = teardownOf.length > 0
    // A teardown runs however what it comes after ended; what it reads from a writer, too. Any task, however what its
    // `after` names ended
    const isEnded = ({ kind }: { kind: string }) => {
      return kind === 'teardown' || kind === 'after' || (isTeardown && kind === 'writesWhatItReads')
    }
    return {
      dependencies: runsAfter
        .filter((edge) => {
          return !isEnded(edge)
        })
        .map(({ before }) => {
          return before
        }),
      runsAfterEndOf: runsAfter.filter(isEnded).map(({ before }) => {
        return before
      }),
      runsEvenAfterFailure: isTeardown,
      stopMode: taskInMode(task, this.options.plan.isFix).isSafeToKill ? 'signal' : 'signalAndWait',
      decideAtTurn: () => {
        return this.track(task.name, this.decideAtTurn(task.name))
      },
      run: (control) => {
        return this.track(task.name, this.runTask(task.name, control))
      },
    }
  }

  private onStateChange(name: string, { state }: Readonly<TaskReport>): void {
    if (state === 'running') {
      this.started.add(name)
    } else if (state === 'failed' || state === 'stopped') {
      this.isStopping = true
    }
  }

  /** The import graph as it is now: asked for again when a task wrote files since it was last asked for. */
  private async currentGraph(): Promise<ImportGraph | undefined> {
    for (;;) {
      if (this.graphFetch) {
        await this.graphFetch
      } else if (this.isGraphStale) {
        this.isGraphStale = false
        this.graphFetch = Promise.resolve(this.options.getImportGraph!())
          .then((graph) => {
            return void (this.importGraph = normalizeImportGraph(graph, this.options.plan.root))
          })
          .finally(() => {
            return (this.graphFetch = undefined)
          })
      } else {
        return this.importGraph
      }
    }
  }

  /** What a task has to do now, from its files as they are now. */
  private async decide(name: string): Promise<Decided> {
    const { task, teardownOf } = this.plannedOf.get(name)!
    const isTeardown = teardownOf.some((owner) => {
      return this.started.has(owner)
    })
    // A teardown of tasks that did not start has nothing to tear down: unless another task needs it, outside a stop
    if (teardownOf.length > 0 && !isTeardown && (this.isStopping || !this.dependencies.has(name))) {
      const reason = `none of the tasks it tears down started (${teardownOf.join(', ')})`
      return {
        decision: { kind: 'skip', reason, removedFiles: [] },
        files: NO_FILES,
        isTeardown,
        importGraph: undefined,
      }
    }
    const importGraph = await this.currentGraph()
    const { plan, ignore } = this.options
    const files = await hashTaskFiles(task, {
      root: plan.root,
      hashCache: this.options.hashCache,
      ignore,
      ...(importGraph ? { importGraph } : {}),
    })
    this.lastSeen.set(name, files)
    const decision = decideTask({
      task,
      entry: this.entryOf(name),
      files,
      selection: plan.selection,
      root: plan.root,
      isForced: plan.isForced,
      isTeardown,
      hasToolArgs: this.hasToolArgs(name),
      ...(importGraph ? { importGraph } : {}),
    })
    return { decision, files, isTeardown, importGraph }
  }

  /** The run gives the task arguments for its tool: it is the one task named. */
  private hasToolArgs(name: string): boolean {
    return this.options.plan.toolArgs.length > 0 && this.plannedOf.get(name)!.isNamed
  }

  private async decideAtTurn(name: string): Promise<Decision> {
    if (this.options.mayRun?.has(name) === false) {
      return { skipReason: NOT_STALE }
    }
    const decided = await this.decide(name)
    if (decided.decision.kind === 'skip') {
      this.afterSkip(name, decided)
      return { skipReason: decided.decision.reason }
    }
    this.decided.set(name, decided)
    return { shouldRun: true, runReason: decided.decision.reason }
  }

  /**
   * A task's run in the queue. A task that was invalidated is not asked `decideAtTurn`: it is decided here. When it
   * passed, its entry is written, and the tasks that read what it wrote are run again.
   *
   * Its log says when its `run` starts, and when it ends with how long it took: `started`, then `passed in 1.5 s`,
   * or on stderr `failed after 1.5 s`, `stopped after 1.5 s` when the run was stopping.
   */
  private async runTask(name: string, control: RunControl): Promise<void> {
    const decided = this.decided.get(name) ?? (await this.decide(name))
    this.decided.delete(name)
    const { decision, files } = decided
    if (decision.kind === 'skip') {
      this.afterSkip(name, decided)
      return
    }
    if (decision.kind === 'group') {
      return
    }
    const { task } = this.plannedOf.get(name)!
    const { plan, ignore } = this.options
    const inMode = taskInMode(task, plan.isFix)
    const log = createTaskLog(name, this.options.print, this.options.formatPrefix)
    const startedAtMs = Date.now()
    const took = () => {
      return formatDuration(Date.now() - startedAtMs)
    }
    log.log('started')
    try {
      await runHandler({
        run: task.run!,
        context: {
          files: decision.files,
          isEverything: decision.isEverything,
          changedFiles: decision.changedFiles,
          removedFiles: decision.removedFiles,
          selection: plan.selection,
          root: plan.root,
          isFix: inMode.isFix,
          toolArgs: this.hasToolArgs(name) ? plan.toolArgs : [],
          log,
        },
        control,
        timeoutMs: task.timeoutMs,
        track: (handler) => {
          return void this.track(name, handler)
        },
      })
      log.log(`passed in ${took()}`)
    } catch (error) {
      const isStopped = control.stopSignal.aborted || control.killSignal.aborted
      log.error(`${isStopped ? 'stopped' : 'failed'} after ${took()}`)
      throw error
    } finally {
      // Its run may have written any file, also one it does not name: what is hashed after it is hashed again
      this.options.hashCache.clear()
    }
    const after = await hashTaskFiles(task, {
      root: plan.root,
      hashCache: this.options.hashCache,
      ignore,
    })
    // A run with arguments for its tool is not its check: its entry stays as it was
    if (!decided.isTeardown && !this.hasToolArgs(name)) {
      this.writeEntry(
        name,
        entryAfterPass({
          task,
          decision,
          previousEntry: this.entryOf(name),
          filesAtTurn: files,
          outputFileHashesAfterRun: after.outputFileHashes,
          passedAtMs: Date.now(),
          ...(decided.importGraph ? { importGraph: decided.importGraph } : {}),
        })
      )
    }
    // Its output files hashed are those of `fixable` too: only those it writes in this run count
    const written = filesWritten(files.outputFileHashes, after.outputFileHashes).filter(inMode.writesOf(plan.root))
    if (written.length > 0) {
      this.isGraphStale = this.options.getImportGraph !== undefined
      this.invalidateReaders(name, written)
    }
  }

  /** A skip that drops removed files from the entry writes it. */
  private afterSkip(name: string, { decision, files }: Decided): void {
    if (decision.kind === 'skip' && decision.removedFiles.length > 0) {
      const { task } = this.plannedOf.get(name)!
      this.writeEntry(
        name,
        entryAfterPass({
          task,
          decision,
          previousEntry: this.entryOf(name),
          filesAtTurn: files,
          outputFileHashesAfterRun: {},
          passedAtMs: Date.now(),
        })
      )
    }
  }

  /**
   * Runs again each task that reads a file the writer wrote and has passed, was skipped or runs. One that what is
   * declared puts before the writer is not: a note says so, and the next round runs it (`runRounds`). When running a
   * task again would run again a teardown that has started, the run is ended instead: what the teardown took away is
   * gone.
   */
  private invalidateReaders(writer: string, written: readonly string[]): void {
    const { root } = this.options.plan
    for (const { task } of this.options.plan.tasks) {
      const reader = task.name
      const { state } = this.queue.reportOf(reader)
      const isDone = state === 'passed' || state === 'skipped' || state === 'running'
      if (reader === writer || !isDone) {
        continue
      }
      const reads = [
        globMatcher(resolveGlobs(task, 'inputFiles', root) ?? [], root),
        globMatcher(resolveGlobs(task, 'configFiles', root) ?? [], root),
        (file: string) => {
          return this.importsOf(reader).has(file)
        },
      ]
      const file = written.find((one) => {
        return reads.some((isRead) => {
          return isRead(one)
        })
      })
      if (file === undefined) {
        continue
      }
      if (this.declaredBefore.get(writer)!.has(reader)) {
        this.notes.push({ kind: 'readBeforeWritten', reader, writer, file })
        continue
      }
      const teardown = this.startedTeardownAfter(reader)
      if (teardown !== undefined) {
        this.queue.end(
          `${writer} wrote ${file}, which ${reader} reads, after ${teardown}, a teardown, started: ` +
            `declare that ${reader} depends on ${writer}`
        )
        return
      }
      this.queue.invalidate(reader, `${writer} wrote ${file}`)
    }
  }

  /** A teardown that has started and would run again if the task ran again: it comes after it. */
  private startedTeardownAfter(name: string): string | undefined {
    const after = reachable([name], (one) => {
      return this.queue.dependentsOf(one)
    })
    return [...after].find((one) => {
      return this.plannedOf.get(one)!.teardownOf.length > 0 && this.started.has(one)
    })
  }

  /**
   * What a `'related'` task reads through imports, as the graph is now: from its input files at its last turn. A file
   * that is about to be written is found too.
   */
  private importsOf(name: string): Set<string> {
    const { task } = this.plannedOf.get(name)!
    const graph = this.importGraph
    const inputs = Object.keys(this.lastSeen.get(name)!.inputFileHashes)
    return task.granularity === 'related' && graph
      ? reachable(inputs, (file) => {
          return graph.get(file) ?? []
        })
      : new Set()
  }

  private entryOf(name: string): TaskRecordEntry | undefined {
    return Object.hasOwn(this.record.passed, name) ? this.record.passed[name] : undefined
  }

  /** Writes the record whole, with the task's new entry. */
  private writeEntry(name: string, entry: TaskRecordEntry | undefined): void {
    this.record = { passed: { ...this.record.passed, [name]: entry! } }
    writeTaskRecord(this.options.recordFile, this.record)
  }

  /** Counts a run or decision of a task as not ended until it has, and gives it back. */
  private track<T>(name: string, work: Promise<T>): Promise<T> {
    this.unsettled.set(name, (this.unsettled.get(name) ?? 0) + 1)
    const ended = () => {
      return void this.unsettled.set(name, this.unsettled.get(name)! - 1)
    }
    work.then(ended, ended)
    return work
  }
}

/** The files that are new, changed or gone in `after` against `before`, sorted. */
function filesWritten(
  before: Readonly<Record<string, string>>,
  after: Readonly<Record<string, string>>
): string[] {
  const files = new Set([...Object.keys(before), ...Object.keys(after)])
  return [...files]
    .filter((file) => {
      return hashOf(before, file) !== hashOf(after, file)
    })
    .sort()
}

/** What the run reports of a task, from what the queue reports of it. */
function taskReportOf(name: string, report: Readonly<TaskReport>) {
  const { thrownError } = report
  const message = thrownError instanceof Error ? thrownError.message : String(thrownError)
  const reason = report.reason ?? (report.state === 'failed' ? message : undefined)
  return {
    name,
    state: report.state as TaskEndState,
    ...(reason === undefined ? {} : { reason }),
    ...(report.durationMs === undefined ? {} : { durationMs: report.durationMs }),
    ...(thrownError === undefined ? {} : { thrownError }),
    rerunCount: report.rerunCount,
  }
}
