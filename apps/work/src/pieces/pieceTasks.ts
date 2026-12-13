/**
 * The state of each task of a piece's plan: from the commits that carry its number (./commits.ts), the `task-done`
 * events that mark it done with no commit, and the roles of the piece's agents at work.
 */
import type { PieceCommit } from './commits'
import type { PlanTask } from './planTasks'
import type { WorkEvent } from '../events/workEvent'
import { filesOfCommits } from './commits'

export type PieceTask = {
  readonly n: number
  readonly title: string
  readonly state: 'done' | 'now' | 'todo'
  /** The files of the commits that carry its number, each once, sorted. */
  readonly files: readonly string[]
  readonly steps: readonly string[]
}

/** An agent's role that names tasks of the plan: `task-2`, or `tasks-1-3`. */
const ROLE_OF_TASKS_PATTERN = /^tasks?-(\d+)(?:-(\d+))?$/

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
  const ownTasks =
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
  const rangesOfRoles = work.rolesAtWork.map(tasksOfRole)
  const isNamedByRole = (n: number) => {
    return rangesOfRoles.some((range) => {
      return range !== undefined && range.first <= n && n <= range.last
    })
  }
  const isUnnamedAtWork = rangesOfRoles.includes(undefined)
  const stated: PieceTask[] = []
  let isNowGuessed = false
  for (const task of ownTasks) {
    const commitsOfTask = work.commits.filter((commit) => {
      return commit.task === task.n
    })
    const isDone = commitsOfTask.length > 0 || markedDone.has(task.n)
    const isGuessedNow: boolean = !isDone && !isNamedByRole(task.n) && isUnnamedAtWork && !isNowGuessed
    isNowGuessed ||= isGuessedNow
    stated.push({
      n: task.n,
      title: task.title,
      state: stateOfTask({ isNow: isNamedByRole(task.n) || isGuessedNow, isDone }),
      files: filesOfCommits(commitsOfTask),
      steps: task.steps,
    })
  }
  return stated
}

function stateOfTask(task: { readonly isNow: boolean; readonly isDone: boolean }): PieceTask['state'] {
  if (task.isNow) {
    return 'now'
  }
  return task.isDone ? 'done' : 'todo'
}

/** The tasks an agent's role names: `task-2` names 2 to 2, `tasks-1-3` 1 to 3; nothing for another role. */
function tasksOfRole(role: string): { readonly first: number; readonly last: number } | undefined {
  const [, first, last = first] = ROLE_OF_TASKS_PATTERN.exec(role) ?? []
  return first === undefined || last === undefined ? undefined : { first: Number(first), last: Number(last) }
}
