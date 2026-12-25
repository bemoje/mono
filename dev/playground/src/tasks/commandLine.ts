import type { AnyTask } from './task'
import type { Executor } from './execute'
import type { NamedInvocation } from './plan'
import type { Plan } from './plan'
import type { RunReport } from './execute'
import type { TaskInvocation } from './plan'
import type { UpToDateCheck } from './upToDate'
import type { UpToDateFlags } from './upToDate'
import type { Wrapper } from './execute'
import { bindCommandLineArguments } from './task'
import { executePlan } from './execute'
import { findTaskFiles } from './discover'
import { formatPlan } from './plan'
import { formatProgressLine } from './summary'
import { formatSummary } from './summary'
import { inProcessExecutor } from './execute'
import { loadTask } from './discover'
/**
 * The command line (design 8.1): the runner's own flags, then tasks by their file names, each followed by its own
 * command-line arguments. Every task file is loaded, every part parsed, the plan made and checked before anything
 * starts; then the plan is printed and the run goes. Nothing here reads the process: the command-line arguments, where
 * to print and the signal to stop on are handed in (./cli.ts hands in the process's).
 */
import path from 'node:path'
import { plainParser } from './parser'
import { planRun } from './plan'

/**
 * Where a run prints: `stdout` for what was asked (help, a list, the plan alone), `stderr` for what it says while it
 * goes.
 */
export interface Output {
  stdout(text: string): void
  stderr(text: string): void
}

/** The runner's flags as read from the command line (or a run from TypeScript), as the rest of a run uses them. */
export interface RunnerFlags extends UpToDateFlags {
  /** How many tasks run at once (`-c`). */
  readonly concurrency: number
  /** After a failure, go on with the tasks that do not depend on the failed one (`-k`). */
  readonly keepGoing: boolean
  /** Show the plan and run nothing (`-p`). */
  readonly planOnly: boolean
  /** The folders the task files are in (`-t`). */
  readonly taskFolders: readonly string[]
  /** Run the tasks in this process, one at a time, for a debugger (`--in-process`). */
  readonly runInProcess: boolean
}

/** What a runner of the command line is made with (`createRunner` makes one from its options). */
export interface RunnerSetup {
  /**
   * The folders the task files are in, relative to where the command runs. Default: `tasks`. `--tasks` overrides it.
   */
  readonly taskFolders?: readonly string[]
  /**
   * Makes the executor that runs each invocation (one task with its arguments), given the runner flags. With
   * `--in-process` it is not asked. Default: every invocation runs in this process.
   */
  readonly createExecutor?: (flags: RunnerFlags) => Executor
  /**
   * Decides which invocations are up to date and may be skipped, and keeps the run record of past passes (design 7).
   * Default: nothing is skipped.
   */
  readonly createUpToDateCheck?: (flags: RunnerFlags) => UpToDateCheck | Promise<UpToDateCheck>
  /** A wrapper around every task's run (P8): it is given the invocation and `next`, which runs the task. */
  readonly wrapper?: Wrapper
  /** Called once the plan is made and shown, before any task starts; the run waits for it. */
  readonly onStart?: (plan: Plan) => void | Promise<void>
  /** Called when the run has ended, before the summary is shown, with what became of every invocation. */
  readonly onEnd?: (report: RunReport) => void | Promise<void>
  /** Called as soon as a task fails, with what it threw. */
  readonly onFailure?: (invocation: TaskInvocation, thrown: unknown) => void
  /**
   * Further reasons to refuse the run before anything starts, found in the plan (a repository's own: its tasks'
   * `metadata`).
   */
  readonly findRefusals?: (plan: Plan) => readonly string[]
  /** The name the runner's help shows for itself. */
  readonly runnerName?: string
}

export const runnerFlagsParser = plainParser({
  options: {
    concurrency: { valueType: 'number', shortFlag: 'c', description: 'How many tasks run at once (1)' },
    keepGoing: {
      valueType: 'boolean',
      shortFlag: 'k',
      description: 'After a failure, go on with what does not depend on it',
    },
    plan: { valueType: 'boolean', shortFlag: 'p', description: 'Show the plan and run nothing' },
    force: { valueType: 'boolean', shortFlag: 'f', description: 'Run everything, whatever the run record says' },
    tasks: {
      valueType: 'string',
      shortFlag: 't',
      description: 'The folders to find tasks in, separated by commas (tasks)',
    },
    root: {
      valueType: 'string',
      description: "The folder that the tasks' inputFiles and outputFiles are relative to (here)",
    },
    runRecordPath: {
      valueType: 'string',
      description: 'Where the run record is kept (.cache/tasks/record.json under the root)',
    },
    inProcess: {
      valueType: 'boolean',
      description: 'Run the tasks in this process, one at a time (for a debugger)',
    },
    list: {
      valueType: 'boolean',
      shortFlag: 'l',
      description: 'List the tasks of the folders, with their descriptions',
    },
  },
})

/** Whether a command-line argument looks like a task file's name, which begins a task's part of the command line. */
const looksLikeTaskFile = (argument: string) => /\.(?:ts|mts|js|mjs)$/.test(argument) && !argument.startsWith('-')

/**
 * Splits the command-line arguments into the runner's own and each task's part: a task's part begins at an argument
 * that is a known task's file name.
 */
export function splitCommandLineByTask(
  commandLineArguments: readonly string[],
  isTaskFile: (argument: string) => boolean
): { runnerArguments: string[]; taskParts: { taskFile: string; commandLineArguments: string[] }[] } {
  const runnerArguments: string[] = []
  const taskParts: { taskFile: string; commandLineArguments: string[] }[] = []
  for (const [i, argument] of commandLineArguments.entries()) {
    const current = taskParts.at(-1)
    if (isTaskFile(argument)) {
      taskParts.push({ taskFile: argument, commandLineArguments: [] })
      continue
    }
    // A lone -- between two tasks, or before the first, is allowed and ignored
    if (
      argument === '--' &&
      (i + 1 >= commandLineArguments.length || isTaskFile(commandLineArguments[i + 1] ?? ''))
    ) {
      continue
    }
    if (current) {
      current.commandLineArguments.push(argument)
    } else {
      runnerArguments.push(argument)
    }
  }
  return { runnerArguments, taskParts }
}

/** Runs a command line to its end, and gives the exit code. */
export async function runCommandLine(
  argv: readonly string[],
  output: Output,
  setup: RunnerSetup = {},
  stopSignal?: AbortSignal
): Promise<number> {
  const runnerName = setup.runnerName ?? 'tasks'
  const firstTask = argv.findIndex(looksLikeTaskFile)
  const runnerArguments = firstTask < 0 ? [...argv] : argv.slice(0, firstTask)
  const parsedFlags = runnerFlagsParser.parse(runnerArguments.filter((argument) => argument !== '--'))
  if ('helpRequested' in parsedFlags) {
    output.stdout(formatRunnerHelp(runnerName))
    return 0
  }
  if ('errorMessages' in parsedFlags) {
    output.stderr(
      [...parsedFlags.errorMessages.map((one) => `error: ${one}`), '', formatRunnerHelp(runnerName)].join('\n')
    )
    return 1
  }
  const [options] = parsedFlags.taskArguments
  const rootFolder = path.resolve(options.root ?? '.')
  const flags: RunnerFlags = {
    concurrency: Math.max(1, Math.floor(options.concurrency ?? 1)),
    keepGoing: options.keepGoing,
    planOnly: options.plan,
    ignoreRunRecord: options.force,
    taskFolders: options.tasks
      ?.split(',')
      .map((one) => one.trim())
      .filter(Boolean) ??
      setup.taskFolders ?? ['tasks'],
    rootFolder,
    runRecordPath: path.resolve(rootFolder, options.runRecordPath ?? '.cache/tasks/record.json'),
    runInProcess: options.inProcess,
  }
  const taskFiles = findTaskFiles(flags.taskFolders, path.resolve('.'))

  if (options.list) {
    output.stdout(await formatTaskList(taskFiles))
    return 0
  }

  const { taskParts } = splitCommandLineByTask(firstTask < 0 ? [] : argv.slice(firstTask), (argument) =>
    taskFiles.has(argument)
  )
  if (taskParts.length === 0) {
    const unknownTaskFile = firstTask < 0 ? undefined : argv[firstTask]
    output.stderr(
      unknownTaskFile
        ? `error: ${unknownTaskFile} is no task of ${flags.taskFolders.join(', ')}; --list lists them`
        : `error: no task named; --list lists the tasks of ${flags.taskFolders.join(', ')}\n\n${formatRunnerHelp(runnerName)}`
    )
    return 1
  }

  const errors: string[] = []
  const loadedTasks = new Map<string, AnyTask>()
  for (const part of taskParts) {
    if (loadedTasks.has(part.taskFile)) {
      continue
    }
    const taskFilePaths = taskFiles.get(part.taskFile) ?? []
    if (taskFilePaths.length !== 1) {
      errors.push(
        `${part.taskFile} is in ${taskFilePaths.length} places: ${taskFilePaths.join(', ')}; give each task file its own name`
      )
      continue
    }
    const outcome = await loadTask(taskFilePaths[0] ?? '')
    if ('error' in outcome) {
      errors.push(outcome.error)
    } else {
      loadedTasks.set(part.taskFile, outcome.task)
    }
  }
  if (errors.length) {
    output.stderr(errors.map((one) => `error: ${one}`).join('\n'))
    return 1
  }

  const namedInvocations: NamedInvocation[] = []
  for (const part of taskParts) {
    const task = loadedTasks.get(part.taskFile)
    if (!task) {
      continue
    }
    const outcome = bindCommandLineArguments(task, part.commandLineArguments)
    if ('helpRequested' in outcome) {
      output.stdout(formatTaskHelp(task, part.taskFile))
      return 0
    }
    if ('errorMessages' in outcome) {
      errors.push(
        [
          `${part.taskFile} ${part.commandLineArguments.join(' ')}`.trim(),
          ...outcome.errorMessages.map((one) => `  error: ${one}`),
          '',
          indent(formatTaskHelp(task, part.taskFile)),
        ].join('\n')
      )
      continue
    }
    namedInvocations.push({
      typedInvocation: outcome.typedInvocation,
      commandLineArguments: part.commandLineArguments,
    })
  }
  if (errors.length) {
    output.stderr(errors.join('\n\n'))
    return 1
  }

  const runResult = await runNamedInvocations(namedInvocations, flags, setup, output, stopSignal)
  return 'report' in runResult && runResult.report.allPassed ? 0 : 'plan' in runResult ? 0 : 1
}

/**
 * Runs the invocations named, once they are named: the command line and the call from TypeScript share it. It prints
 * the plan (or the refusals), then runs it (unless only the plan was asked), printing a line as each invocation starts
 * and ends, and the summary.
 */
export async function runNamedInvocations(
  namedInvocations: readonly NamedInvocation[],
  flags: RunnerFlags,
  setup: RunnerSetup,
  output: Output,
  stopSignal?: AbortSignal
): Promise<{ refusalMessages: readonly string[] } | { plan: Plan } | { report: RunReport }> {
  const upToDateCheck = setup.createUpToDateCheck ? await setup.createUpToDateCheck(flags) : undefined
  const plan = planRun(namedInvocations, upToDateCheck?.planOptions ?? {})
  const refusals = 'refusalMessages' in plan ? plan.refusalMessages : (setup.findRefusals?.(plan) ?? [])
  if ('refusalMessages' in plan || refusals.length) {
    output.stderr(['refused, nothing was run:', ...refusals.map((refusal) => `- ${refusal}`)].join('\n'))
    return { refusalMessages: refusals }
  }
  if (flags.planOnly) {
    output.stdout(formatPlan(plan))
    return { plan }
  }
  output.stderr(formatPlan(plan))
  await setup.onStart?.(plan)
  const executor = flags.runInProcess ? inProcessExecutor : (setup.createExecutor?.(flags) ?? inProcessExecutor)
  const report = await executePlan(plan, {
    executor,
    concurrency: flags.runInProcess ? 1 : flags.concurrency,
    keepGoing: flags.keepGoing,
    ...(setup.wrapper ? { wrapper: setup.wrapper } : {}),
    ...upToDateCheck?.executeOptions,
    onTaskStateChange: (invocation, taskReport) => {
      if (taskReport.state === 'failed') {
        setup.onFailure?.(invocation, taskReport.thrownError)
      }
      const line = formatProgressLine(invocation, taskReport)
      if (line) {
        output.stderr(line)
      }
    },
    ...(stopSignal ? { stopSignal } : {}),
  })
  const notes = upToDateCheck?.checkAfterRun?.(report) ?? []
  await setup.onEnd?.(report)
  output.stderr([formatSummary(report), ...notes.map((explanation) => `note: ${explanation}`)].join('\n'))
  return { report }
}

const indent = (text: string) =>
  text
    .split('\n')
    .map((line) => (line ? `  ${line}` : line))
    .join('\n')

/**
 * A task's help: its file, its description, its command-line arguments, what it depends on and what it says of itself.
 */
export function formatTaskHelp(task: AnyTask, file: string): string {
  const dependencyNames = task.withTypes((typed) =>
    typed
      .dependsOn()
      .map((dependency) => `${dependency.task.name}${dependency.onlyWhen ? ' (when its condition holds)' : ''}`)
  )
  const lines = [
    dependencyNames.length ? `Depends on: ${dependencyNames.join(', ')}` : '',
    task.runsBefore().length
      ? `Runs before: ${task
          .runsBefore()
          .map((one) => one.name)
          .join(', ')}`
      : '',
    task.runsAfter().length
      ? `Runs after: ${task
          .runsAfter()
          .map((one) => one.name)
          .join(', ')}`
      : '',
    task.runsAfterEvenOnFailure().length
      ? `Runs after, even on failure: ${task
          .runsAfterEvenOnFailure()
          .map((one) => one.name)
          .join(', ')}`
      : '',
    task.readsWholeRepository ? 'Reads the whole repository.' : '',
    task.readsState.length
      ? `Reads the state: ${task.readsState.map((reading) => reading.state.name).join(', ')}`
      : '',
    task.changesState.length
      ? `Changes the state: ${task.changesState.map((state) => state.name).join(', ')}`
      : '',
    task.isDestructive ? 'Destructive: it runs only when named on the command line.' : '',
    task.listensToStopSignal ? 'Listens to the stop signal.' : '',
    task.isSafeToKill ? 'Safe to kill: it may be ended at once when the run stops.' : '',
  ].filter(Boolean)
  return [
    `${file}: ${task.description}`,
    '',
    task.withTypes((typed) => typed.parser.help()),
    ...(lines.length ? ['', ...lines] : []),
  ].join('\n')
}

/** The runner's own help. */
export function formatRunnerHelp(runnerName: string): string {
  return [
    `Usage: ${runnerName} [runner flags] <task file> [its arguments] [<task file> [its arguments] ...]`,
    '',
    'Runs the tasks named, and every task they depend on, each once, in order, skipping what is up to date.',
    'A task is named by its file name (deploy.ts); its arguments follow it. <task file> --help shows its help.',
    '',
    runnerFlagsParser.help().replace(/^Usage: .*\n\n/, ''),
  ].join('\n')
}

/** The tasks of the folders, with their descriptions. */
async function formatTaskList(taskFiles: ReadonlyMap<string, readonly string[]>): Promise<string> {
  const rows: [string, string][] = []
  for (const [file, taskFilePaths] of [...taskFiles].sort(([a], [b]) => a.localeCompare(b))) {
    if (taskFilePaths.length !== 1) {
      rows.push([file, `in ${taskFilePaths.length} places: ${taskFilePaths.join(', ')}`])
      continue
    }
    const outcome = await loadTask(taskFilePaths[0] ?? '')
    rows.push([file, 'task' in outcome ? outcome.task.description : `(${outcome.error})`])
  }
  if (!rows.length) {
    return 'no tasks found'
  }
  const width = Math.max(...rows.map(([file]) => file.length))
  return rows.map(([file, text]) => `${file.padEnd(width)}  ${text}`).join('\n')
}
