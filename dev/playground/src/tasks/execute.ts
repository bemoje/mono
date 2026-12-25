import type { AnyTask } from './task'
import { AsyncDependencyQueue } from '@bemoje/queue'
import type { Decision } from '@bemoje/queue'
import { EDGE_KINDS_REQUIRING_PASS } from './plan'
import type { PlainData } from './plainData'
import type { Plan } from './plan'
import type { RunControl } from '@bemoje/queue'
import type { StopMode } from '@bemoje/queue'
import type { TaskDefinitions } from '@bemoje/queue'
import type { TaskInvocation } from './plan'
import type { TaskReport } from '@bemoje/queue'
import type { TaskResult } from './plainData'
import type { TaskState } from '@bemoje/queue'
import { formatReason } from './reasons'
/**
 * Running a plan (design 6). The plan's invocations and edges become the queue's task definitions; when an invocation's
 * turn comes, its condition and then whether it is up to date decide whether it runs; an executor runs it inside the
 * repository's wrapper; and the outcome of every invocation is reported.
 */
import { runAsTask } from './runningTask'

/**
 * An executor runs one invocation and gives back its result: in a worker thread of its own (`workerExecutor`,
 * ./workers.ts), or in this process (`inProcessExecutor`, below, for tests and a debugger). The runner chooses one; a
 * repository's runner may hand in its own.
 */
export interface Executor {
  execute(invocation: TaskInvocation, control: RunControl, context: RunContext): Promise<TaskResult>
}

/**
 * What a running task may tell the run while it runs: what it did to a state it declares in `changesState`. The
 * executor passes it on from `reportStateChange` in the task's code.
 */
export interface RunContext {
  reportStateChange(stateName: string, reportedChange: PlainData): void
}

/** A change a task reported of a state while it ran, as plain data of the state's type. */
export interface ReportedStateChange {
  readonly stateName: string
  readonly reportedChange: PlainData
}

/**
 * A wrapper that a repository puts around every task's run (P8). It is given the invocation and `next`, a function that
 * runs the task, and does what it needs before and after, such as starting a timer, loading settings or opening a
 * connection. It returns what `next()` returned.
 */
export type Wrapper = (invocation: TaskInvocation, next: () => Promise<TaskResult>) => Promise<TaskResult>

/**
 * Decides, when an invocation's turn has come, whether it runs or is skipped because it is up to date (design 7). The
 * up-to-date check (upToDate.ts) gives one; without it, every invocation runs.
 */
export type DecideAtTurn = (invocation: TaskInvocation) => Promise<Decision>

/** How `executePlan` runs a plan: what runs each invocation, how many at once, and whom it tells what happened. */
export interface ExecuteOptions {
  /** What runs each invocation, in a worker or in this process. */
  readonly executor: Executor
  /** How many invocations run at once. Default: 1. */
  readonly concurrency?: number
  /**
   * Whether, after a failure, the run goes on with the invocations that do not depend on the failed one. Default:
   * false.
   */
  readonly keepGoing?: boolean
  /** Put around every task's run. Default: none. */
  readonly wrapper?: Wrapper
  /** Asked when an invocation's turn comes. Default: every invocation runs. */
  readonly decideAtTurn?: DecideAtTurn
  /**
   * Told when an invocation passed, so that the run record keeps it, with the progress of the run so far, through which
   * it may invalidate an invocation (design 7.3: a task found to have written a file another read), and the changes it
   * reported of the states it changes.
   */
  readonly onPassed?: (
    invocation: TaskInvocation,
    result: TaskResult,
    run: RunProgress,
    reportedStateChanges: readonly ReportedStateChange[]
  ) => void | Promise<void>
  /** Told when an invocation failed or was stopped, so that the run record drops it. */
  readonly onFailed?: (invocation: TaskInvocation) => void
  /** Told when invocations were invalidated, so that the run record drops them. */
  readonly onInvalidated?: (invocations: readonly TaskInvocation[]) => void
  /** Told every change of an invocation's task state (running, passed, failed, ...), for the lines the run prints. */
  readonly onTaskStateChange?: (invocation: TaskInvocation, report: Readonly<TaskReport>) => void
  /** When it is aborted (Ctrl+C), the run stops. */
  readonly stopSignal?: AbortSignal
  /** How long a task that listens to its stop signal and is safe to kill is given to end after the signal. */
  readonly stopGracePeriodMs?: number
  /** How long a killed task is given to be gone before the run ends, saying that it does not stop. */
  readonly killGracePeriodMs?: number
}

/**
 * The progress of a run so far, as the up-to-date check sees it after an invocation passed: what passed, what is
 * ordered before what, and a way to invalidate an invocation found to depend on a file that one that ran later wrote.
 */
export interface RunProgress {
  /** The invocations that have passed in this run, before this one. */
  passedInvocations(): readonly TaskInvocation[]
  /** Whether `later` waits for `earlier`, directly or through others. */
  isOrderedBefore(earlier: TaskInvocation, later: TaskInvocation): boolean
  /** Invalidates an invocation, so that it runs again, once (design 7.4). */
  invalidate(invocation: TaskInvocation, reason: string): void
}

/** What became of one invocation in a run: its state, why, and its result or what it threw. */
export interface InvocationOutcome {
  readonly invocation: TaskInvocation
  /** `passed`, `failed`, `skipped`, `not run` or `stopped` once the run has ended. */
  readonly state: TaskState
  /**
   * Why it was skipped, not run or stopped, or why it was invalidated, as the short text of the reason
   * (`formatReason`, ./reasons.ts), such as `unchanged, passed 4 min ago`.
   */
  readonly reason?: string
  /** What its task returned, when it passed. */
  readonly result?: unknown
  /** What its task threw, when it failed. */
  readonly thrownError?: unknown
  /** How long it ran, in milliseconds, when it ran. */
  readonly durationMs?: number
  /** How many times it was invalidated and run again in this run. */
  readonly rerunCount: number
}

/** What became of a whole run: every invocation's outcome, and whether everything passed. */
export interface RunReport {
  /** The outcome of every invocation, in the plan's order. */
  readonly outcomes: readonly InvocationOutcome[]
  /** Why the run was ended, when something happened that could not be put right (P7). */
  readonly fatalReason?: string
  /** Whether every invocation passed or was skipped, and the run was not ended. */
  readonly allPassed: boolean
}

/** Runs a plan to its end and reports every outcome. It never rejects because a task failed. */
export async function executePlan(plan: Plan, options: ExecuteOptions): Promise<RunReport> {
  const invocationsById = new Map(
    plan.plannedInvocations.map((entry) => [entry.invocation.invocationId, entry.invocation])
  )
  const wrapper: Wrapper = options.wrapper ?? ((_invocation, next) => next())
  const holder: { queue?: AsyncDependencyQueue<string> } = {}

  const contextOf = (invocation: TaskInvocation, reportedStateChanges: ReportedStateChange[]): RunContext => ({
    reportStateChange: (stateName, reportedChange) => {
      const isDeclared = invocation.task.changesState.some((state) => state.name === stateName)
      if (isDeclared) {
        reportedStateChanges.push({ stateName, reportedChange })
        return
      }
      holder.queue?.end(
        `${invocation.displayName} reported a change of the state ${stateName}, which its task does not declare: add the state to the changesState of ${invocation.task.name}, so that the tasks that read it run after it (P6)`
      )
    },
  })

  const waitsOn = (invocationId: string) =>
    plan.edges.filter((edge) => edge.thenInvocationId === invocationId).map((edge) => edge.firstInvocationId)
  const runProgress: RunProgress = {
    passedInvocations: () =>
      plan.plannedInvocations
        .map((entry) => entry.invocation)
        .filter((one) => holder.queue?.reportOf(one.invocationId).state === 'passed'),
    isOrderedBefore: (earlier, later) => {
      const todo = [later.invocationId]
      const visited = new Set(todo)
      for (let next = todo.pop(); next !== undefined; next = todo.pop()) {
        for (const before of waitsOn(next)) {
          if (before === earlier.invocationId) {
            return true
          }
          if (!visited.has(before)) {
            visited.add(before)
            todo.push(before)
          }
        }
      }
      return false
    },
    invalidate: (invocation, reason) => holder.queue?.invalidate(invocation.invocationId, reason),
  }

  const taskDefinitions: TaskDefinitions<string> = {}
  for (const entry of plan.plannedInvocations) {
    const { invocation } = entry
    const incoming = plan.edges.filter((edge) => edge.thenInvocationId === invocation.invocationId)
    taskDefinitions[invocation.invocationId] = {
      dependencies: [
        ...new Set(
          incoming
            .filter((edge) => EDGE_KINDS_REQUIRING_PASS.has(edge.edgeKind))
            .map((edge) => edge.firstInvocationId)
        ),
      ],
      runsAfterEndOf: [
        ...new Set(
          incoming
            .filter((edge) => !EDGE_KINDS_REQUIRING_PASS.has(edge.edgeKind))
            .map((edge) => edge.firstInvocationId)
        ),
      ],
      run: async (control: RunControl) => {
        // Only this pass's reports count: a run again after an invalidation starts with none
        const reportedStateChanges: ReportedStateChange[] = []
        const result = await wrapper(invocation, () =>
          options.executor.execute(invocation, control, contextOf(invocation, reportedStateChanges))
        )
        await options.onPassed?.(invocation, result, runProgress, reportedStateChanges)
        return result
      },
      decideAtTurn: () => decideTurn(plan, invocation, options.decideAtTurn),
      stopMode: stopModeOf(invocation.task),
      runsEvenAfterFailure: incoming.some((edge) => edge.edgeKind === 'runsAfterEvenOnFailure'),
    }
  }

  const queue = new AsyncDependencyQueue<string>({
    concurrency: options.concurrency ?? 1,
    taskDefinitions,
    keepGoing: options.keepGoing ?? false,
    displayNameOf: (invocationId) => invocationsById.get(invocationId)?.displayName ?? invocationId,
    ...(options.stopGracePeriodMs === undefined ? {} : { stopGracePeriodMs: options.stopGracePeriodMs }),
    ...(options.killGracePeriodMs === undefined ? {} : { killGracePeriodMs: options.killGracePeriodMs }),
    onStateChange: (invocationId, report) => {
      const invocation = invocationsById.get(invocationId)
      if (!invocation) {
        return
      }
      if (report.state === 'failed' || report.state === 'stopped') {
        options.onFailed?.(invocation)
      }
      options.onTaskStateChange?.(invocation, report)
    },
    onInvalidate: (invocationIds) =>
      options.onInvalidated?.(
        invocationIds.flatMap((invocationId) => {
          const invocation = invocationsById.get(invocationId)
          return invocation ? [invocation] : []
        })
      ),
  })
  holder.queue = queue
  const stopOnSignal = () => queue.stop('it was asked to stop')
  options.stopSignal?.addEventListener('abort', stopOnSignal)
  try {
    const report = await queue.run()
    const outcomes = plan.plannedInvocations.map(({ invocation }): InvocationOutcome => {
      const taskReport = report.taskReports.get(invocation.invocationId) ?? { state: 'not run', rerunCount: 0 }
      return {
        invocation,
        state: taskReport.state,
        rerunCount: taskReport.rerunCount,
        ...(taskReport.reason === undefined ? {} : { reason: taskReport.reason }),
        ...(taskReport.state === 'passed' ? { result: taskReport.result } : {}),
        ...(taskReport.thrownError === undefined ? {} : { thrownError: taskReport.thrownError }),
        ...(taskReport.durationMs === undefined ? {} : { durationMs: taskReport.durationMs }),
      }
    })
    const allPassed =
      report.fatalReason === undefined &&
      outcomes.every((one) => one.state !== 'failed' && one.state !== 'stopped' && one.state !== 'not run')
    return {
      outcomes,
      allPassed,
      ...(report.fatalReason === undefined ? {} : { fatalReason: report.fatalReason }),
    }
  } finally {
    options.stopSignal?.removeEventListener('abort', stopOnSignal)
  }
}

/**
 * Decides an invocation's turn: first whether it is wanted at all (named, a dependency without a condition, the target
 * of a hook, or a dependency whose condition holds now), then whether it is up to date.
 */
async function decideTurn(
  plan: Plan,
  invocation: TaskInvocation,
  decideAtTurn: DecideAtTurn | undefined
): Promise<Decision> {
  if (!invocation.isNamedOnCommandLine && !invocation.isAddedAsHookTarget) {
    const dependentEdges = plan.edges.filter(
      (edge) => edge.firstInvocationId === invocation.invocationId && edge.edgeKind === 'dependsOn'
    )
    const isWanted = dependentEdges.some((edge) => !edge.onlyWhen || edge.onlyWhen())
    if (!isWanted) {
      return {
        skipReason: formatReason({
          kind: 'conditionSaidNo',
          dependentDisplayNames: dependentEdges.map((edge) => edge.declaredBy),
        }),
      }
    }
  }
  if (!decideAtTurn) {
    return { shouldRun: true }
  }
  const decision = await decideAtTurn(invocation)
  // Why it runs is told only where the plan could not say it: where it said maybe
  const plannedAction = plan.plannedInvocations.find((entry) => entry.invocation === invocation)?.action
  if ('shouldRun' in decision && plannedAction !== 'maybe') {
    return { shouldRun: true }
  }
  return decision
}

/**
 * The executor that runs each invocation in this process, one at a time: for tests, and for stepping through a task
 * with a debugger. A task here cannot be ended at once: one that is safe to kill is waited for, and when it does
 * not end, the run says that it does not stop.
 */
export const inProcessExecutor: Executor = {
  execute: (invocation, control, context) =>
    runAsTask({ stopSignal: control.stopSignal, reportStateChange: context.reportStateChange }, () =>
      invocation.typedInvocation.run()
    ),
}

/**
 * Where the two stop facts of a task become the queue's stop mode, the queue keeping its own words. A task that does
 * not listen and is not safe to kill is waited for; one that listens and is safe to kill gets the signal and is ended
 * after the grace period; one that is safe to kill and does not listen is ended at once; one that listens and is not
 * safe to kill gets the signal and is waited for, however long it takes.
 */
export function stopModeOf(task: Pick<AnyTask, 'listensToStopSignal' | 'isSafeToKill'>): StopMode {
  if (task.listensToStopSignal) {
    return task.isSafeToKill ? 'signal' : 'signalAndWait'
  }
  return task.isSafeToKill ? 'kill' : 'wait'
}
