import type { Plan } from './types/Plan'
import type { PlanNote } from './types/PlanNote'
import type { PlannedTask } from './types/PlannedTask'

/**
 * The lines that show a plan: how many tasks run and are skipped, then one line for each task, in order, with what it
 * would do and why, then its notes, the tasks that may run again in one line, and a `warning:` line for each task that
 * runs before tasks that each write what it reads. A refused plan gives why instead.
 *
 * @example
 * ```
 * plan: 4 to run, 1 skipped
 *   install          skipped: nothing it reads changed
 *   eslint-check     3 files changed
 *   typecheck        whole repo: libs/string/src/strRepeat.ts changed
 *   test             5 files affected by 2 changed files
 * ```
 */
export function formatPlan(plan: Plan): string[] {
  if (plan.refusals.length > 0) {
    return [
      'refused:',
      ...plan.refusals.map((refusal) => {
        return `  ${refusal}`
      }),
    ]
  }
  const countOf = (kind: string) => {
    return plan.tasks.filter(({ decision }) => {
      return decision.kind === kind
    }).length
  }
  const groupCount = countOf('group')
  const groups = groupCount === 0 ? '' : `, ${groupCount} group${groupCount === 1 ? '' : 's'}`
  const header = `plan: ${countOf('run')} to run, ${countOf('skip')} skipped${groups}`
  const width =
    Math.max(
      0,
      ...plan.tasks.map(({ task }) => {
        return task.name.length
      })
    ) + 3
  return [
    header,
    ...(plan.foldersToEmpty.length > 0 ? [`  empties first: ${plan.foldersToEmpty.join(', ')}`] : []),
    ...plan.tasks.map((planned) => {
      return `  ${planned.task.name.padEnd(width)}${whatItDoes(planned, plan)}`
    }),
    ...plan.notes.flatMap((note) => {
      return note.kind === 'matchesNoFile'
        ? [`  note: the ${note.option} glob ${note.glob} of ${note.task} matches no file`]
        : []
    }),
    ...mayRunAgainLine(plan),
    ...plan.notes.flatMap((note) => {
      return note.kind === 'runsBeforeWriters' ? [runsBeforeWritersLine(note)] : []
    }),
  ]
}

/** The tasks that may run again, in one line; none when there are none. */
function mayRunAgainLine(plan: Plan): string[] {
  const tasks = plan.notes.flatMap((note) => {
    return note.kind === 'mayRunAgain' ? [note.task] : []
  })
  return tasks.length === 0
    ? []
    : [`  may run again, when a task after them rewrites what they read: ${tasks.join(', ')}`]
}

/** The warning that a task runs before tasks that write what it reads, and what to do when it must come last. */
function runsBeforeWritersLine({ task, writers, file }: Extract<PlanNote, { kind: 'runsBeforeWriters' }>): string {
  const writes = writers.length === 1 ? 'writes' : 'write'
  return (
    `  warning: ${task} runs before ${writers.join(', ')}, which ${writes} what it reads (${file}): ` +
    `if ${task} must come last, declare the order with dependsOn or after`
  )
}

/** What one task would do, and why. */
function whatItDoes({ task, decision, teardownOf }: PlannedTask, plan: Plan): string {
  if (decision.kind === 'group') {
    return 'group'
  }
  if (decision.kind === 'skip') {
    return `skipped: ${decision.reason}`
  }
  if (decision.scope === 'changed' || task.inputFiles === undefined || teardownOf.length > 0) {
    return decision.reason
  }
  if (task.granularity === 'whole') {
    return `whole repo: ${decision.reason}`
  }
  if (task.granularity === 'related' && !plan.hasImportGraph) {
    return `whole repo, no import graph: ${decision.reason}`
  }
  if (decision.isEverything) {
    return `all files: ${decision.reason}`
  }
  const count = decision.files.length
  return `${count} file${count === 1 ? '' : 's'} in the selection: ${decision.reason}`
}
