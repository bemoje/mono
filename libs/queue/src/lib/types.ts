/** A map of task definitions by name. If T is not provided, it will not be used. */
export type TaskDefinitions<TaskNames extends string, T = Record<string, unknown>> = {
  [K in TaskNames]: TaskDefinition<TaskNames, K> & T
}

/**
 * The other names: with names known to the compiler a task cannot depend on itself; with any string, the queue refuses
 * it.
 */
type ExcludeSelf<TaskNames extends string, T extends string> = string extends TaskNames
  ? TaskNames
  : Exclude<TaskNames, T>

/** What a node is in: waiting on others, ready for a free place, running, or ended in one of the five ways. */
export type TaskState = 'waiting' | 'ready' | 'running' | 'passed' | 'failed' | 'skipped' | 'not run' | 'stopped'

/** The states a node ends in. */
export type EndedState = Extract<TaskState, 'passed' | 'failed' | 'skipped' | 'not run' | 'stopped'>

/**
 * How a running node may be stopped: left to end (`wait`), asked through its stop signal and ended after a time
 * (`signal`), asked through its stop signal and left to end however long it takes (`signalAndWait`), or ended at once
 * (`kill`).
 */
export type StopMode = 'wait' | 'signal' | 'signalAndWait' | 'kill'

/**
 * What a running task is given: `stopSignal` is aborted to ask it to stop where that is safe, and `killSignal` is
 * aborted to say that it is being ended now.
 */
export interface RunControl {
  readonly stopSignal: AbortSignal
  readonly killSignal: AbortSignal
}

/**
 * What a task's turn decides before it runs: run it (with why, when that is worth telling), or skip it for the reason
 * given.
 */
export type Decision = { readonly shouldRun: true; readonly runReason?: string } | { readonly skipReason: string }

/** One task of the queue: what it waits for, its work, and how it is decided, ordered and stopped. */
export type TaskDefinition<TaskNames extends string, T extends string> = {
  /** Must have passed (or been skipped) before this one starts; when one fails, this one is not run. */
  dependencies: readonly NoInfer<ExcludeSelf<TaskNames, T>>[]
  /** Must have ended, whatever the outcome, before this one starts. */
  runsAfterEndOf?: readonly NoInfer<ExcludeSelf<TaskNames, T>>[]
  /** The work. What it returns is the node's result; what it throws, its failure. */
  run: (control: RunControl) => unknown
  /** Asked when its turn comes, unless the node was invalidated: whether it runs or is skipped. */
  decideAtTurn?: () => Decision | Promise<Decision>
  /** Among nodes ready at the same time, the higher runs first; the same, the one defined first. */
  priority?: number
  /** How it may be stopped while it runs. Default: `wait`. */
  stopMode?: StopMode
  /** Starts also while the queue is stopping (a failure, a stop asked): the place for cleanup. */
  runsEvenAfterFailure?: boolean
}

/** A definition as the queue holds it, whichever task it is of: every task definition of the map is one. */
export type StoredTaskDefinition<TaskNames extends string> = Omit<
  TaskDefinition<TaskNames, never>,
  'dependencies' | 'runsAfterEndOf'
> & {
  dependencies: readonly TaskNames[]
  runsAfterEndOf?: readonly TaskNames[]
}

/** What a queue is made with: its tasks, how many run at once, and what it tells as they run. */
export interface AsyncDependencyQueueOptions<TaskNames extends string> {
  /** How many tasks run at once. */
  concurrency: number
  /** Every task of the queue, by name. */
  taskDefinitions: TaskDefinitions<TaskNames>
  /** After a failure, go on with what does not need the failed one, instead of starting nothing new. */
  keepGoing?: boolean
  /** How long a node stopped with `signal` is given before it is ended. Default: 10 seconds. */
  stopGracePeriodMs?: number
  /**
   * How long a node that was ended is given to be gone before the run ends saying it does not stop. Default: 5 seconds.
   */
  killGracePeriodMs?: number
  /** A task's name as the messages show it. Default: the name. */
  displayNameOf?: (name: TaskNames) => string
  /** Told every change of a node's state. */
  onStateChange?: (name: TaskNames, report: Readonly<TaskReport>) => void
  /** Told the names of the tasks that an invalidation invalidated, before they run again. */
  onInvalidate?: (names: readonly TaskNames[]) => void
}

/** What became of one task: its state, why, its result or what it threw, and when and how long it ran. */
export interface TaskReport {
  state: TaskState
  /** Why it is in its state, when that is not plain: skipped, not run, stopped, invalidated. */
  reason?: string
  /** What `run` returned, when it passed. */
  result?: unknown
  /** What `run` threw, when it failed or was stopped. */
  thrownError?: unknown
  /** When it last started, in milliseconds since 1970 (`Date.now()`). */
  startedAtMs?: number
  /** How long its last run took, in milliseconds. */
  durationMs?: number
  /** How many times it was invalidated and run again in this run. */
  rerunCount: number
}

/** The end of a run: every task's report, and why the run was ended when it could not go on. */
export interface QueueReport<TaskNames extends string> {
  taskReports: ReadonlyMap<TaskNames, Readonly<TaskReport>>
  /** Set when the run was ended because something could not be put right. */
  fatalReason?: string
}

/**
 * The name that {@link TaskDefinitions} had in version 1.
 *
 * @deprecated Use {@link TaskDefinitions}.
 */
export type TaskMap<TaskNames extends string, T = Record<string, unknown>> = TaskDefinitions<TaskNames, T>

/**
 * The name that {@link AsyncDependencyQueueOptions} had in version 1.
 *
 * @deprecated Use {@link AsyncDependencyQueueOptions}.
 */
export type IAsyncDependencyQueueOptions<TaskNames extends string> = AsyncDependencyQueueOptions<TaskNames>
