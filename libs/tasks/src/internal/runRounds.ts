import type { Plan } from '../types/Plan'
import type { RoundReport } from './RoundReport'
import type { RunReport } from '../types/RunReport'
import { TaskRun } from './TaskRun'
import type { TaskRunOptions } from './TaskRunOptions'
import type { TaskRunReport } from '../types/TaskRunReport'
import { describeWrites } from './describeWrites'
import { reachable } from './reachable'

/**
 * How many rounds of running again a run may take. One is what a run needs where a fixer rewrote what the ones before
 * it read; a second, where a rerun fix makes the one after it write once more. Still stale after a third, the tasks
 * undo each other.
 */
const MAX_RERUN_ROUNDS = 3

/**
 * Runs a plan in rounds, until every task has seen the files as they are at the end. A round that passed, where a task
 * wrote a file that one declared before it had read (`readBeforeWritten`), is followed by another, on the record as it
 * left it: there run the stale readers and the tasks that come after them, each decided by the record, and no other.
 * A later round is not forced and gives no tool arguments; the task given them does not run again. Still stale after
 * `MAX_RERUN_ROUNDS` such rounds, the run is ended. The report is of the whole run: each task as its last round left
 * it.
 */
export async function runRounds(options: TaskRunOptions): Promise<RunReport> {
  const { plan } = options
  const later: Plan = { ...plan, isForced: false, toolArgs: [] }
  let run = new TaskRun(options)
  const rounds: Round[] = [{ report: await run.run(), mayRun: undefined }]
  while (isStale(rounds.at(-1)!.report) && rounds.length <= MAX_RERUN_ROUNDS) {
    const mayRun = afterStale(plan, rounds.at(-1)!.report)
    run = new TaskRun({ ...options, ...run.carry(), plan: later, mayRun })
    rounds.push({ report: await run.run(), mayRun })
  }
  return reportOf(plan, rounds)
}

/** A round's report, with the tasks it might run: undefined for all. */
type Round = { readonly report: RoundReport; readonly mayRun: ReadonlySet<string> | undefined }

function isStale(report: RoundReport): boolean {
  return report.isPassed && report.notes.length > 0
}

/** The stale readers of a round, and every task that comes after one; never the task given tool arguments. */
function afterStale(plan: Plan, report: RoundReport): Set<string> {
  const comesAfter = new Map<string, string[]>()
  for (const { task, runsAfter } of plan.tasks) {
    for (const { before } of runsAfter) {
      comesAfter.set(before, [...(comesAfter.get(before) ?? []), task.name])
    }
  }
  const stale = report.notes.map(({ reader }) => {
    return reader
  })
  const found = reachable(stale, (name) => {
    return comesAfter.get(name) ?? []
  })
  for (const { task, isNamed } of plan.tasks) {
    if (plan.toolArgs.length > 0 && isNamed) {
      found.delete(task.name)
    }
  }
  return found
}

/** The report of the whole run, from its rounds. */
function reportOf(plan: Plan, rounds: readonly Round[]): RunReport {
  const last = rounds.at(-1)!.report
  const unsettled = isStale(last)
    ? `still stale after ${MAX_RERUN_ROUNDS} rounds of running again, the tasks undo each other: ${describeWrites(last.notes, true)}`
    : undefined
  const fatalReason = last.fatalReason ?? unsettled
  return {
    plan,
    isPassed: last.isPassed && unsettled === undefined,
    tasks: plan.tasks.map(({ task }, index) => {
      return rounds.slice(1).reduce((was, { report, mayRun }) => {
        return laterOf(was, report.tasks[index], mayRun!, task.run !== undefined)
      }, rounds[0].report.tasks[index])
    }),
    ...(fatalReason === undefined ? {} : { fatalReason }),
    ...(last.stopReason === undefined ? {} : { stopReason: last.stopReason }),
    leftRunning: last.leftRunning,
    reruns: rounds.slice(1).map(({ report }, index) => {
      return {
        tasks: report.tasks
          .filter((task, at) => {
            return hasRun(task) && plan.tasks[at].task.run !== undefined
          })
          .map(({ name }) => {
            return name
          }),
        because: rounds[index].report.notes,
      }
    }),
  }
}

/**
 * A task as a later round leaves it: as it was when the round skipped it, or did not run it when it was not to run;
 * else as it ended there, one more rerun when it ran (a group does not).
 */
function laterOf(
  was: TaskRunReport,
  now: TaskRunReport,
  mayRun: ReadonlySet<string>,
  hasOwnRun: boolean
): TaskRunReport {
  if (now.state === 'skipped' || (now.state === 'not run' && !mayRun.has(now.name))) {
    return was
  }
  return { ...now, rerunCount: was.rerunCount + now.rerunCount + (hasOwnRun && hasRun(now) ? 1 : 0) }
}

function hasRun({ state }: TaskRunReport): boolean {
  return state === 'passed' || state === 'failed' || state === 'stopped'
}
