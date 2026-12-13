/**
 * The state of each task of a piece's plan: from the commits that carry its number (./commits.ts), the `task-done`
 * events that mark it done with no commit, and the roles of the piece's agents at work.
 */
import type { PieceCommit } from './commits'
import type { PlanTask } from './planTasks'
import type { WorkEvent } from '../events/workEvent'

export type PieceTask = {
  readonly n: number
  readonly title: string
  readonly state: 'done' | 'now' | 'todo'
  /** The files of the commits that carry its number, each once. */
  readonly files: readonly string[]
  readonly steps: readonly string[]
}

/** An agent's role that names tasks of the plan: `task-2`, or `tasks-1-3`. */
const ROLE_OF_TASKS = /^tasks?-(\d+)(?:-(\d+))?$/

/**
 * The piece's own tasks with their state, by the roles of its agents at work: now when a role names it (`task-N`,
 * `tasks-N-M`); else done when a commit carries the number or a `task-done` of `events` names it; else now for the
 * first not done and not named, while an agent whose role names no task is at work.
 *
 * @param plan.own - The numbers of the piece's own tasks; all of the plan's when none are said.
 */
export function pieceTasks(
  plan: { readonly tasks: readonly PlanTask[]; readonly own: readonly number[] | undefined },
  work: {
    readonly commits: readonly PieceCommit[]
    readonly events: readonly WorkEvent[]
    readonly rolesAtWork: readonly string[]
  }
): PieceTask[] {
  const { tasks, own } = plan
  const mine =
    own && own.length > 0
      ? tasks.filter((task) => {
          return own.includes(task.n)
        })
      : tasks
  const markedDone = new Set(
    work.events.flatMap((event) => {
      return event.type === 'task-done' ? [event.task] : []
    })
  )
  const named = work.rolesAtWork.map(tasksOfRole)
  const isAtWork = (n: number) => {
    return named.some((range) => {
      return range !== undefined && range.first <= n && n <= range.last
    })
  }
  const isUnnamedAtWork = named.includes(undefined)
  let nowTaken = false
  return mine.map((task) => {
    const carrying = work.commits.filter((commit) => {
      return commit.task === task.n
    })
    const done = carrying.length > 0 || markedDone.has(task.n)
    const guessed = !done && !isAtWork(task.n) && isUnnamedAtWork && !nowTaken
    const isNow = isAtWork(task.n) || guessed
    const state: PieceTask['state'] = isNow ? 'now' : done ? 'done' : 'todo'
    if (guessed) {
      nowTaken = true
    }
    return {
      n: task.n,
      title: task.title,
      state,
      files: [
        ...new Set(
          carrying.flatMap((commit) => {
            return commit.files
          })
        ),
      ],
      steps: task.steps,
    }
  })
}

/** The tasks an agent's role names: `task-2` names 2 to 2, `tasks-1-3` 1 to 3; nothing for another role. */
function tasksOfRole(role: string): { readonly first: number; readonly last: number } | undefined {
  const [, first, last = first] = ROLE_OF_TASKS.exec(role) ?? []
  return first === undefined || last === undefined ? undefined : { first: Number(first), last: Number(last) }
}
