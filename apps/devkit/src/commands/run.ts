import repo from '../../../../repo.config.ts'
import type { ConsoleLike } from '@bemoje/cli/ConsoleLike'
import type { Plan } from '@bemoje/tasks/Plan'
import { GATE_TASKS } from '../lib/gateTasks'
import colors from 'ansi-colors'
import { createImportGraph } from '../lib/createImportGraph'
import { formatPlan } from '@bemoje/tasks/formatPlan'
import { formatRunReport } from '@bemoje/tasks/formatRunReport'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import { loadRepoGlobs } from '../lib/repoGlobs'
import { parseConcurrency } from '../lib/buildWorkspaces'
import { planRun } from '@bemoje/tasks/planRun'
import { runTasks } from '@bemoje/tasks/runTasks'
import { sortRunArguments } from '../lib/sortRunArguments'
import { unlessCancelled } from '../lib/unlessCancelled'

/** The options of `dk run`. */
export interface RunOptions {
  plan?: boolean
  force?: boolean
  fix?: boolean
  concurrency?: string
  list?: boolean
  select?: boolean
}

/** A line of the summary that is red: what did not pass, and why the run ended. */
const PROBLEM = /^(failed|stopped|not run|ended|left running|refused)\b/

/** A line of the plan that is yellow. */
const WARNING = /^\s*warning:/

/**
 * `dk run <names and globs...>`: runs the tasks named (`GATE_TASKS`), and every task they reach, through
 * `runTasks` with the import graph of the repo (`createImportGraph`), skipping what nothing changed for. Any other
 * argument is a glob that narrows the run (`sortRunArguments`). It prints the plan, its warnings in yellow, then the
 * lines of the tasks, each with the task's name in cyan in front, then the summary, with what did not pass in red. The
 * exit code is 1 when the run did not pass; when tasks were left running, the process is ended. The first Ctrl+C stops
 * the run (what runs is stopped, nothing new starts), the second ends the process with 130.
 *
 * The tasks take their globs from what the repo says when the run starts (`loadRepoGlobs`): its repo.config.ts, its
 * ignore files and its tsconfig files. What it cannot take of them is a warning each, and the run goes on. A repo
 * without a repo.config.ts is told so, as a refused command line.
 *
 * With `list`, it prints the tasks and what each does; with `plan`, the plan, and runs nothing. With `fix`, the
 * tasks that can repair what they check do so (`isFix` of `runTasks`); without it, they only check. With `select`, the
 * tasks are picked in a prompt of them all, where those named are picked already; picking none runs nothing.
 *
 * The words after `--` of the command line (`argv`) go to the tool of the one task named (`toolArgs` of `runTasks`):
 * they are among the words given last, and are taken for no task or glob.
 */
export async function runAction(
  words: string[],
  opts: RunOptions,
  { logger, argv }: { logger: ConsoleLike; argv: readonly string[] }
): Promise<void> {
  const root = getRepoRootDirpath()
  const toolArgs = argv.includes('--') ? argv.slice(argv.indexOf('--') + 1) : []
  const given = words.slice(0, words.length - toolArgs.length)
  const names = opts.select ? await selectTasks(given) : given
  if (!names) {
    logger.log('No task selected. Nothing run.')
    return
  }
  if (opts.list) {
    const width =
      Math.max(
        ...GATE_TASKS.map(({ name }) => {
          return name.length
        })
      ) + 3
    printLines(
      GATE_TASKS.map(({ name, summary }) => {
        return `${name.padEnd(width)}${summary ?? ''}`
      }),
      logger
    )
    return
  }

  let tasks, selection, concurrency, problems
  try {
    ;({ tasks, selection } = await sortRunArguments(names, GATE_TASKS, root))
    concurrency = parseConcurrency(opts.concurrency ?? '4')
    // The globs of the tasks: from repo.config.ts, the ignore files and the tsconfig files of the repo
    ;({ problems } = await loadRepoGlobs(root))
  } catch (error) {
    logger.error(colors.red((error as Error).message))
    process.exitCode = 1
    return
  }
  // What it could not take of the config is left out: a warning each, and the run goes on (`platform-check` fails)
  for (const { message } of problems) {
    logger.warn(message)
  }
  const isForced = !!opts.force
  const isFix = !!opts.fix

  if (opts.plan) {
    const plan = await planRun({
      root,
      tasks,
      selection,
      isForced,
      isFix,
      toolArgs,
      recordFile: repo.paths.caches.taskRecord,
      importGraph: await createImportGraph(root),
    })
    printLines(planLines(plan), logger)
    process.exitCode = plan.refusals.length > 0 ? 1 : 0
    return
  }

  const controller = new AbortController()
  let interrupts = 0
  const onSigint = () => {
    if (++interrupts > 1) {
      process.exit(130)
    }
    logger.error(colors.yellow('Stopping the run. Ctrl+C again ends it at once.'))
    controller.abort()
  }
  process.on('SIGINT', onSigint)
  const started = Date.now()
  let report
  try {
    report = await runTasks({
      root,
      tasks,
      selection,
      isForced,
      isFix,
      toolArgs,
      recordFile: repo.paths.caches.taskRecord,
      concurrency,
      stopSignal: controller.signal,
      getImportGraph: () => {
        return createImportGraph(root)
      },
      onPlan: (plan) => {
        return printLines([...planLines(plan), ''], logger)
      },
      // The task's name in cyan in front of each line, as `createWorkspaceLog` prints it
      formatPrefix: (name) => {
        return colors.cyan(`[${name}]:`)
      },
      print: (line, stream) => {
        return stream === 'stdout' ? logger.log(line) : logger.error(line)
      },
    })
  } finally {
    process.off('SIGINT', onSigint)
  }

  if (report.plan.refusals.length === 0) {
    logger.log('')
    let isProblem = false
    for (const line of formatRunReport(report)) {
      isProblem = line.startsWith(' ') ? isProblem : PROBLEM.test(line)
      logger.log(isProblem ? colors.red(line) : line)
    }
    logger.log(`in ${((Date.now() - started) / 1000).toFixed(1)} s`)
  }
  process.exitCode = report.isPassed ? 0 : 1
  if (report.leftRunning.length > 0) {
    process.exit(process.exitCode)
  }
}

/**
 * The words of `dk run` with the tasks among them replaced by those picked in a prompt of every task, where the tasks
 * given are picked already. Undefined when none is picked, or the prompt is cancelled.
 */
async function selectTasks(words: string[]): Promise<string[] | undefined> {
  const isTask = (word: string) => {
    return GATE_TASKS.some(({ name }) => {
      return name === word
    })
  }
  const { searchCheckbox } = await import('@bemoje/prompt/searchCheckbox')
  const answer = searchCheckbox({
    message: 'The tasks to run:',
    choices: GATE_TASKS.map(({ name, summary }) => {
      return {
        value: name,
        description: summary,
        checked: words.includes(name),
      }
    }),
    pageSize: 50,
  })
  const picked = await unlessCancelled(answer)
  return picked?.length
    ? [
        ...picked,
        ...words.filter((word) => {
          return !isTask(word)
        }),
      ]
    : undefined
}

/** The lines of the plan, its warnings in yellow. */
function planLines(plan: Plan): string[] {
  return formatPlan(plan).map((line) => {
    return WARNING.test(line) ? colors.yellow(line) : line
  })
}

function printLines(lines: readonly string[], logger: ConsoleLike): void {
  for (const line of lines) {
    logger.log(line)
  }
}
