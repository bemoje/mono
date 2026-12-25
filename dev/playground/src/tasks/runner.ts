import type { Executor } from './execute'
import type { FilesImportedBy } from './filesImportedBy'
import type { InvocationOutcome } from './execute'
import type { Output } from './commandLine'
import type { Plan } from './plan'
import type { RunReport } from './execute'
import type { RunnerFlags } from './commandLine'
import type { RunnerSetup } from './commandLine'
import type { Task } from './task'
import type { TaskArguments } from './plainData'
import type { TaskInvocation } from './plan'
import type { TaskResult } from './plainData'
import type { TypedInvocation } from './task'
import { bindArguments } from './task'
import { checkUpToDateWithRunRecord } from './upToDate'
import { invocationIdOf } from './plan'
import { isPlainData } from './plainData'
/**
 * A repository's own runner (design 8.2): the command line and the call from TypeScript, with what the repository hands
 * in: a wrapper around every task's run, functions called at the start, the end and a failure of the run, the function
 * that finds the files a task imports, where the run record is kept, and the type of its tasks' `metadata`. Each has a
 * plain default, so the tool works alone. The call from TypeScript takes tasks with their typed arguments, does
 * everything the command line does, and gives back each result typed as its task's.
 */
import path from 'node:path'
import { runCommandLine } from './commandLine'
import { runNamedInvocations } from './commandLine'
import { workerExecutor } from './workers'

// The types a repository's runner is written with, so that it imports them all from this file
export type { FilesImportedBy } from './filesImportedBy'
export type { InvocationOutcome, RunReport } from './execute'
export type { TaskInvocation, Plan, PlannedInvocation, PredictedAction } from './plan'
export {
  formatReason,
  formatInclusionReasons,
  type ActionReason,
  type DecidedAtTurnCause,
  type InclusionReason,
} from './reasons'
export type { TaskResult } from './plainData'
export type { PassedRunEntry, RunRecord, StateChangeLog, StateChangeRecord } from './runRecord'

/**
 * An invocation as the wrapper sees it: one task with its arguments (`deploy 1.2 eu` and `deploy 1.3 eu` are two
 * invocations of one task), with its task's `metadata` read as the repository's own type.
 */
export interface RunnerInvocation<Metadata> extends TaskInvocation {
  readonly metadata: Metadata
}

/** What a repository hands its runner; every part has a plain default. */
export interface RunnerOptions<Metadata> {
  /** The runner's name, which its help shows. Default: `tasks`. */
  readonly runnerName?: string
  /** The folders its task files are in, relative to where the command runs. Default: `tasks`. */
  readonly taskFolders?: readonly string[]
  /**
   * The root: the folder that the tasks' `inputFiles` and `outputFiles` globs and the run record file are relative to.
   * Default: where the command runs. The flag `--root` overrides it.
   */
  readonly rootFolder?: string
  /**
   * The run record: the file in which the runner remembers which invocations passed and with what input files
   * ({@link RunRecord}), so that the next run can skip what has not changed. A path relative to the root (the folder
   * given with `--root`, by default where the command runs). Default: `.cache/tasks/record.json`. The flag `--run-record-path`
   * overrides it.
   */
  readonly runRecordPath?: string
  /**
   * A function that is given one file and returns every file it imports, directly or through other files (absolute
   * paths, the file itself first). The runner hashes them into the task's input hash (a hash of everything a task's
   * result depends on), so a change to any of them runs the task again. Default: the tool's own, which follows relative
   * imports only (./filesImportedBy.ts).
   */
  readonly filesImportedBy?: FilesImportedBy
  /**
   * Makes the executor that runs each invocation (one task with its arguments). Default: each invocation runs in a
   * worker thread of its own.
   */
  readonly createExecutor?: (flags: RunnerFlags) => Executor
  /**
   * A wrapper around every task's run (P8). The runner calls it with the invocation (the task with its arguments and
   * `metadata`) and `next`, a function that runs the task; what it does before and after `await next()` happens before
   * and after the task (a timer, loading settings, starting a service the task needs). It returns what `next()`
   * returned.
   */
  readonly wrapper?: (
    invocation: RunnerInvocation<Metadata>,
    next: () => Promise<TaskResult>
  ) => Promise<TaskResult>
  /** Called once the plan is made and shown, before any task starts; the run waits for it. */
  readonly onStart?: (plan: Plan) => void | Promise<void>
  /** Called when the run has ended, before the summary is shown, with what became of every invocation. */
  readonly onEnd?: (report: RunReport) => void | Promise<void>
  /** Called as soon as a task fails, with what it threw, while the rest of the run goes on stopping. */
  readonly onFailure?: (invocation: RunnerInvocation<Metadata>, thrown: unknown) => void
}

/**
 * Reads a task's `metadata` field as the repository's own type, or throws saying what is wrong. The runner asks it of
 * every task in the run before anything starts, and a throw refuses the run (P5).
 */
export type ReadMetadata<Metadata> = (metadata: unknown, taskName: string) => Metadata

/**
 * A task with its typed arguments, as `call(task, ...taskArguments)` makes it, for a run from TypeScript
 * (`runner.run`).
 */
export interface Call<Result extends TaskResult> {
  readonly typedInvocation: TypedInvocation<Result>
}

/**
 * What became of one call: `passed` with its result typed as its task's; `skipped` because the run record of past
 * passes showed nothing had changed since its last pass; `failed` with what it threw; `not run` or `stopped` with why.
 * A reason is the short text the plan and the summary print (`formatReason`), such as `unchanged, passed 4 min ago`.
 */
export type CallOutcome<Result extends TaskResult> =
  | { readonly state: 'passed'; readonly result: Result; readonly durationMs: number }
  | { readonly state: 'skipped'; readonly reason: string }
  | { readonly state: 'failed'; readonly thrownError: unknown }
  | { readonly state: 'not run' | 'stopped'; readonly reason: string }

/** The outcome of each call, in the order of the calls. */
export type CallOutcomes<Calls extends readonly Call<TaskResult>[]> = {
  -readonly [K in keyof Calls]: Calls[K] extends Call<infer Result> ? CallOutcome<Result> : never
}

/** What `runner.run` gives back: what became of each call, and of the whole run. */
export interface CallReport<Calls extends readonly Call<TaskResult>[]> {
  /** Each call's outcome, typed as its task's. */
  readonly callOutcomes: CallOutcomes<Calls>
  /**
   * What became of every invocation of the run (each task with its arguments, the tasks the calls depend on too), in
   * the order of the plan.
   */
  readonly allOutcomes: readonly InvocationOutcome[]
  /** Whether every invocation passed or was skipped as up to date. */
  readonly allPassed: boolean
  /**
   * Why the run was ended when something could not be put right (P7), or why it was refused before anything started.
   */
  readonly fatalReason?: string
  /** The reasons the run was refused before anything started, one per line, when it was. */
  readonly refusalMessages?: readonly string[]
}

/** How a run from TypeScript (`runner.run`) runs: the command line's runner flags, as options. */
export interface CallOptions {
  /** How many tasks run at once (`-c`). Default: 1. */
  readonly concurrency?: number
  /** After a failure, go on with the tasks that do not depend on the failed one (`-k`). Default: false. */
  readonly keepGoing?: boolean
  /** Run everything, whatever the run record of past passes says (`-f`). Default: false. */
  readonly ignoreRunRecord?: boolean
  /** Run the tasks in this process, one at a time, for a debugger (`--in-process`). Default: false. */
  readonly runInProcess?: boolean
  /** Make the plan and run nothing: each call's outcome is then `not run`. */
  readonly planOnly?: boolean
  /** Where it shows its plan, its progress and its summary. Default: nowhere. */
  readonly output?: Output
  /** When it fires, the run is stopped as Ctrl+C stops it. */
  readonly stopSignal?: AbortSignal
}

/** A repository's runner: its command line, and the TypeScript call. */
export interface Runner {
  /** Runs a command line (the command-line arguments after the script's name), and gives the exit code. */
  main(argv: readonly string[], output: Output, stopSignal?: AbortSignal): Promise<number>
  /** Runs tasks with their typed arguments, and every task they depend on, and gives back each result typed. */
  run<const Calls extends readonly Call<TaskResult>[]>(
    calls: Calls,
    options?: CallOptions
  ): Promise<CallReport<Calls>>
}

/** Names a task with its arguments for `runner.run`, the arguments checked by the compiler against its parameters. */
export function call<Arguments extends TaskArguments, Result extends TaskResult>(
  task: Task<Arguments, Result>,
  ...taskArguments: Arguments
): Call<Result> {
  return { typedInvocation: bindArguments(task, taskArguments) }
}

/**
 * A result that came back from a run, as the type of its call's task. The runner ran exactly this call's task, whose
 * result type is `Result` and plain data (the compiler checked that at `defineTask`), and a structured clone gives
 * plain data back as it was. This is the one place where the compiler takes that for granted; what can be checked here
 * is that it is still plain data.
 */
function isResultOfCall<Result extends TaskResult>(_call: Call<Result>, value: unknown): value is Result {
  return value === undefined || isPlainData(value)
}

function callOutcomeOf<Result extends TaskResult>(
  requestedCall: Call<Result>,
  outcome: InvocationOutcome | undefined
): CallOutcome<Result> {
  if (!outcome) {
    return { state: 'not run', reason: 'it was not part of the run' }
  }
  if (outcome.state === 'passed') {
    if (isResultOfCall(requestedCall, outcome.result)) {
      return { state: 'passed', result: outcome.result, durationMs: outcome.durationMs ?? 0 }
    }
    return { state: 'failed', thrownError: new Error('its result did not come back as plain data') }
  }
  if (outcome.state === 'failed') {
    return { state: 'failed', thrownError: outcome.thrownError }
  }
  if (outcome.state === 'skipped') {
    return { state: 'skipped', reason: outcome.reason ?? '' }
  }
  return { state: outcome.state === 'stopped' ? 'stopped' : 'not run', reason: outcome.reason ?? '' }
}

/** Each call's outcome, in order, typed. */
function callOutcomesOf<Calls extends readonly Call<TaskResult>[]>(
  calls: Calls,
  outcomesByInvocationId: ReadonlyMap<string, InvocationOutcome>
): CallOutcomes<Calls> {
  const outcomeOfCall = <Result extends TaskResult>(requestedCall: Call<Result>) =>
    callOutcomeOf(
      requestedCall,
      outcomesByInvocationId.get(
        invocationIdOf(requestedCall.typedInvocation.task, requestedCall.typedInvocation.taskArguments)
      )
    )
  return mapCalls(calls, outcomeOfCall)
}

/**
 * Maps each call to its outcome. A tuple mapped with `map` is an array to the compiler, which cannot follow a mapped
 * tuple type through it: each place was made from the call in that place by `outcomeOfCall` (typed per call), so the
 * array is the mapped tuple when it has as many places. That count is what is checked.
 */
function mapCalls<Calls extends readonly Call<TaskResult>[]>(
  calls: Calls,
  outcomeOfCall: <Result extends TaskResult>(requestedCall: Call<Result>) => CallOutcome<Result>
): CallOutcomes<Calls> {
  const callOutcomes: CallOutcome<TaskResult>[] = calls.map((requestedCall) => outcomeOfCall(requestedCall))
  if (isCallOutcomes(calls, callOutcomes)) {
    return callOutcomes
  }
  throw new Error('the outcomes do not match the calls (a bug of the runner)')
}

function isCallOutcomes<Calls extends readonly Call<TaskResult>[]>(
  calls: Calls,
  callOutcomes: readonly CallOutcome<TaskResult>[]
): callOutcomes is CallOutcomes<Calls> {
  return callOutcomes.length === calls.length
}

const SILENT_OUTPUT: Output = { stdout: () => {}, stderr: () => {} }

/** Makes a runner whose tasks' `metadata` is not read: the wrapper sees it as undefined. */
export function createRunner(options?: RunnerOptions<undefined> & { readonly readMetadata?: undefined }): Runner
/**
 * Makes a runner whose tasks' `metadata` is read as `Metadata` by `readMetadata`, for every invocation before anything
 * starts.
 */
export function createRunner<Metadata>(
  options: RunnerOptions<Metadata> & { readonly readMetadata: ReadMetadata<Metadata> }
): Runner
export function createRunner<Metadata>(
  options:
    | (RunnerOptions<undefined> & { readonly readMetadata?: undefined })
    | (RunnerOptions<Metadata> & { readonly readMetadata: ReadMetadata<Metadata> }) = {}
): Runner {
  if (options.readMetadata === undefined) {
    return makeRunner<undefined>(options, () => {})
  }
  return makeRunner(options, options.readMetadata)
}

function makeRunner<Metadata>(options: RunnerOptions<Metadata>, readMetadata: ReadMetadata<Metadata>): Runner {
  const metadataByInvocationId = new Map<string, Metadata>()
  const withMetadata = (invocation: TaskInvocation): RunnerInvocation<Metadata> => {
    const metadataReadBefore = metadataByInvocationId.get(invocation.invocationId)
    return {
      ...invocation,
      metadata:
        metadataReadBefore === undefined
          ? readMetadata(invocation.task.metadata, invocation.task.name)
          : metadataReadBefore,
    }
  }
  const { wrapper, onFailure } = options
  const setup: RunnerSetup = {
    ...(options.runnerName ? { runnerName: options.runnerName } : {}),
    ...(options.taskFolders ? { taskFolders: options.taskFolders } : {}),
    createExecutor: options.createExecutor ?? (() => workerExecutor()),
    createUpToDateCheck: (flags) =>
      checkUpToDateWithRunRecord(
        flags,
        options.filesImportedBy ? { filesImportedBy: options.filesImportedBy } : {}
      ),
    ...(wrapper ? { wrapper: (invocation, next) => wrapper(withMetadata(invocation), next) } : {}),
    ...(options.onStart ? { onStart: options.onStart } : {}),
    ...(options.onEnd ? { onEnd: options.onEnd } : {}),
    ...(onFailure ? { onFailure: (invocation, thrown) => onFailure(withMetadata(invocation), thrown) } : {}),
    findRefusals: (plan) =>
      plan.plannedInvocations.flatMap(({ invocation }) => {
        try {
          metadataByInvocationId.set(
            invocation.invocationId,
            readMetadata(invocation.task.metadata, invocation.task.name)
          )
          return []
        } catch (error) {
          return [
            `${invocation.task.name}: its metadata is refused: ${error instanceof Error ? error.message : String(error)}`,
          ]
        }
      }),
  }
  const rootAndRunRecordFlags = [
    ...(options.rootFolder ? ['--root', options.rootFolder] : []),
    ...(options.runRecordPath ? ['--run-record-path', options.runRecordPath] : []),
  ]
  return {
    main: (argv, output, stopSignal) =>
      runCommandLine([...rootAndRunRecordFlags, ...argv], output, setup, stopSignal),
    run: async (calls, callOptions = {}) => {
      const rootFolder = path.resolve(options.rootFolder ?? '.')
      const flags: RunnerFlags = {
        concurrency: Math.max(1, Math.floor(callOptions.concurrency ?? 1)),
        keepGoing: callOptions.keepGoing ?? false,
        planOnly: callOptions.planOnly ?? false,
        ignoreRunRecord: callOptions.ignoreRunRecord ?? false,
        taskFolders: options.taskFolders ?? ['tasks'],
        rootFolder,
        runRecordPath: path.resolve(rootFolder, options.runRecordPath ?? '.cache/tasks/record.json'),
        runInProcess: callOptions.runInProcess ?? false,
      }
      const namedInvocations = calls.map((requestedCall) => ({
        typedInvocation: requestedCall.typedInvocation,
        commandLineArguments: undefined,
      }))
      const runResult = await runNamedInvocations(
        namedInvocations,
        flags,
        setup,
        callOptions.output ?? SILENT_OUTPUT,
        callOptions.stopSignal
      )
      const allOutcomes = 'report' in runResult ? runResult.report.outcomes : []
      const callOutcomes = callOutcomesOf(
        calls,
        new Map(allOutcomes.map((outcome) => [outcome.invocation.invocationId, outcome]))
      )
      if ('refusalMessages' in runResult) {
        return { callOutcomes, allOutcomes, allPassed: false, refusalMessages: runResult.refusalMessages }
      }
      if ('plan' in runResult) {
        return { callOutcomes, allOutcomes, allPassed: true }
      }
      return {
        callOutcomes,
        allOutcomes,
        allPassed: runResult.report.allPassed,
        ...(runResult.report.fatalReason ? { fatalReason: runResult.report.fatalReason } : {}),
      }
    },
  }
}
