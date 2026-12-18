/**
 * The state of each subtask of a work's plan: from the commits that carry its number (./commits.ts), the `task-done`
 * events that mark it done with no commit, and the roles of the work's agents running.
 */
import type { Commit } from './commits'
import type { PlanSubtask } from './planSubtasks'
import type { WrittenEvent } from '../events/writtenEvent'
import { filesOfCommits } from './commits'

export type WorkSubtask = {
  readonly n: number
  readonly title: string
  readonly state: 'done' | 'now' | 'todo'
  /** The files of the commits that carry its number, each once, sorted. */
  readonly files: readonly string[]
  readonly steps: readonly string[]
}

/** An agent's role that names subtasks of the plan: `task-2`, or `tasks-1-3`. */
const ROLE_OF_SUBTASKS_PATTERN = /^tasks?-(\d+)(?:-(\d+))?$/

/**
 * The work's own subtasks with their state, by the roles of its agents running: now when a role names it (`task-N`,
 * `tasks-N-M`); else done when a commit carries the number or a `task-done` of `events` names it; else now for the
 * first not done and not named, while an agent whose role names no subtask is running.
 *
 * @param plan.own - The numbers of the work's own subtasks; all of the plan's when none are said.
 */
export function workSubtasks(
  plan: { readonly subtasks: readonly PlanSubtask[]; readonly own: readonly number[] | undefined },
  evidence: {
    readonly commits: readonly Commit[]
    readonly events: readonly WrittenEvent[]
    readonly runningRoles: readonly string[]
  }
): WorkSubtask[] {
  const { subtasks, own } = plan
  const ownSubtasks =
    own && own.length > 0
      ? subtasks.filter((subtask) => {
          return own.includes(subtask.n)
        })
      : subtasks
  const markedDone = new Set(
    evidence.events.flatMap((event) => {
      return event.type === 'task-done' ? [event.task] : []
    })
  )
  const rangesOfRoles = evidence.runningRoles.map(subtasksOfRole)
  const isNamedByRole = (n: number) => {
    return rangesOfRoles.some((range) => {
      return range !== undefined && range.first <= n && n <= range.last
    })
  }
  const isUnnamedRunning = rangesOfRoles.includes(undefined)
  const stated: WorkSubtask[] = []
  let isNowGuessed = false
  for (const subtask of ownSubtasks) {
    const commitsOfSubtask = evidence.commits.filter((commit) => {
      return commit.subtask === subtask.n
    })
    const isDone = commitsOfSubtask.length > 0 || markedDone.has(subtask.n)
    const isGuessedNow: boolean = !isDone && !isNamedByRole(subtask.n) && isUnnamedRunning && !isNowGuessed
    isNowGuessed ||= isGuessedNow
    stated.push({
      n: subtask.n,
      title: subtask.title,
      state: stateOfSubtask({ isNow: isNamedByRole(subtask.n) || isGuessedNow, isDone }),
      files: filesOfCommits(commitsOfSubtask),
      steps: subtask.steps,
    })
  }
  return stated
}

function stateOfSubtask(subtask: { readonly isNow: boolean; readonly isDone: boolean }): WorkSubtask['state'] {
  if (subtask.isNow) {
    return 'now'
  }
  return subtask.isDone ? 'done' : 'todo'
}

/** The subtasks an agent's role names: `task-2` names 2 to 2, `tasks-1-3` 1 to 3; nothing for another role. */
function subtasksOfRole(role: string): { readonly first: number; readonly last: number } | undefined {
  const [, first, last = first] = ROLE_OF_SUBTASKS_PATTERN.exec(role) ?? []
  return first === undefined || last === undefined ? undefined : { first: Number(first), last: Number(last) }
}
