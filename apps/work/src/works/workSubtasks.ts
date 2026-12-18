/**
 * The state of each subtask of a work's definition: done as ./workStage.ts `doneTimes` says, and now while an agent
 * whose role names it is running.
 */
import type { Commit } from './commits'
import type { DefinedSubtask } from './workDefinition'
import type { WorkDefinition } from './workDefinition'
import { filesOfCommits } from './commits'
import { subtaskOfRole } from './subtaskOrder'

export type WorkSubtask = DefinedSubtask & {
  readonly state: 'done' | 'now' | 'todo'
  /** The files of the commits that carry its number, each once, sorted. */
  readonly files: readonly string[]
}

/**
 * The subtasks of the definition with their state: now when the role of an agent running names it (`subtask-N`); else
 * done when `done` has its time; else now for the first not done and not named, while an agent whose role names no
 * subtask is running.
 *
 * @param evidence.done - When each subtask was done, in the definition's order.
 */
export function workSubtasks(
  definition: WorkDefinition,
  evidence: {
    readonly done: readonly (string | undefined)[]
    readonly commits: readonly Commit[]
    readonly runningRoles: readonly string[]
  }
): WorkSubtask[] {
  const namedByRoles = new Set(
    evidence.runningRoles.map((role) => {
      const named = subtaskOfRole(role, definition)
      return named?.kind === 'subtask' ? named.n : undefined
    })
  )
  const isUnnamedRunning = namedByRoles.has(undefined)
  let isNowGuessed = false
  return definition.subtasks.map((subtask, i) => {
    const isDone = evidence.done[i] !== undefined
    const isNamed = namedByRoles.has(subtask.n)
    const isGuessedNow = !isDone && !isNamed && isUnnamedRunning && !isNowGuessed
    isNowGuessed ||= isGuessedNow
    const commits = evidence.commits.filter((commit) => {
      return commit.subtask === subtask.n
    })
    return {
      ...subtask,
      state: stateOfSubtask({ isNow: isNamed || isGuessedNow, isDone }),
      files: filesOfCommits(commits),
    }
  })
}

function stateOfSubtask(subtask: { readonly isNow: boolean; readonly isDone: boolean }): WorkSubtask['state'] {
  if (subtask.isNow) {
    return 'now'
  }
  return subtask.isDone ? 'done' : 'todo'
}
