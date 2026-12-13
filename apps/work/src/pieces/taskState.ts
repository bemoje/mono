/**
 * What a commit says of the work, and a plan task's state from it: a commit whose message has a whole line
 * `Work: <handle>` belongs to that piece, and one with a whole line `Task: N` carries task N of its plan, or the task a
 * `commit-placed` event gives it. A `task-done` event marks a task done that no commit names. The caller runs `git log`.
 *
 * The lines are read here, not by git's trailer reading: git reads a trailer only from the message's last paragraph,
 * and a commit often ends with a `Co-Authored-By:` paragraph after them.
 */
import type { PlanTask } from './planTasks'
import type { WorkEvent } from '../events/workEvents'
import { workOfText } from './workNames'

/** How many characters of a commit's sha name it where a person reads it. */
export const SHORT_SHA_LENGTH = 7

const RECORD = '\u001e'
const FIELD = '\u001f'

/**
 * The arguments of `git` (not of `git log`: `-c` comes before `log`) whose output `commitsOf` reads; the caller adds the
 * range at the end.
 */
export const TASK_LOG_ARGS: readonly string[] = [
  '-c',
  'core.quotepath=false',
  'log',
  '--no-color',
  '--name-only',
  `--format=${RECORD}%H${FIELD}%P${FIELD}%cI${FIELD}%s${FIELD}%b${FIELD}`,
]

export type TaskCommit = {
  readonly sha: string
  readonly subject: string
  /** When it was committed, ISO. */
  readonly at: string
  /** The piece of work its `Work:` line names. */
  readonly work?: string
  /** The number its `Task:` line names; `'none'` when the line says none; nothing when it has no such line. */
  readonly task?: number | 'none'
  /** Its task was given by a `commit-placed` event, not by its message. */
  readonly placed?: true
  readonly files: readonly string[]
  readonly merge: boolean
}

const TASK_LINE = /^Task: (\d+|none)$/i

/** An agent's role that names tasks of the plan: `task-2`, or `tasks-1-3`. */
const ROLE_OF_TASKS = /^tasks?-(\d+)(?:-(\d+))?$/

/** The last whole line of the body that reads `Task: <number>` or `Task: none`; a mention inside a sentence is not one. */
function taskOf(body: string): number | 'none' | undefined {
  let task: number | 'none' | undefined
  for (const line of body.split(/\r?\n/)) {
    const value = TASK_LINE.exec(line.trim())?.[1]?.toLowerCase()
    if (value) {
      task = value === 'none' ? 'none' : Number(value)
    }
  }
  return task
}

/** A time git printed, as the ISO text the events have (UTC), so that the two compare as texts; empty when it is none. */
function isoOf(time: string): string {
  const at = new Date(time.trim())
  return Number.isNaN(at.getTime()) ? '' : at.toISOString()
}

/** The commits in the output of `git log` run with `TASK_LOG_ARGS`, newest first as git gave them. */
export function commitsOf(logOutput: string): TaskCommit[] {
  return logOutput
    .split(RECORD)
    .filter((record) => {
      return record.trim()
    })
    .map((record) => {
      const [sha = '', parents = '', at = '', subject = '', body = '', filesText = ''] = record.split(FIELD)
      const task = taskOf(body)
      const work = workOfText(body)?.handle
      return {
        sha,
        subject,
        at: isoOf(at),
        ...(work === undefined ? {} : { work }),
        ...(task === undefined ? {} : { task }),
        files: filesText
          .split(/\r?\n/)
          .map((file) => {
            return file.trim()
          })
          .filter(Boolean),
        merge: parents.trim().split(/\s+/).filter(Boolean).length > 1,
      }
    })
}

export type TaskRow = {
  readonly n: number
  readonly title: string
  readonly state: 'done' | 'now' | 'todo'
  /** The files of the commits that carry its number, each once. */
  readonly files: readonly string[]
  readonly steps: readonly string[]
}

/** The commits with the task each one's newest `commit-placed` of `events` gives it, when its message has no `Task:` line. */
export function withPlacedTasks(commits: readonly TaskCommit[], events: readonly WorkEvent[]): TaskCommit[] {
  return commits.map((commit) => {
    const placing = events.findLast((event) => {
      return event.type === 'commit-placed' && commit.sha.startsWith(event.commit)
    })
    return commit.task === undefined && placing?.type === 'commit-placed'
      ? { ...commit, task: placing.task ?? 'none', placed: true }
      : commit
  })
}

/**
 * The piece's own tasks (`own`; all of them when none are said) with their state, by the roles of its agents at work:
 * now when a role names it (`task-N`, `tasks-N-M`); else done when a commit carries the number or a `task-done` of
 * `events` names it; else now for the first not done and not named, while an agent whose role names no task is at work.
 */
export function planTaskRows(
  tasks: readonly PlanTask[],
  own: readonly number[] | undefined,
  work: { readonly commits: readonly TaskCommit[]; readonly events: readonly WorkEvent[] },
  rolesAtWork: readonly string[]
): TaskRow[] {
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
  const named = rolesAtWork.map(tasksOfRole)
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
    const state: TaskRow['state'] = isNow ? 'now' : done ? 'done' : 'todo'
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

/** The commits that should name a task and do not: no `Task:` line, and not a merge. */
export function commitsWithNoTask(commits: readonly TaskCommit[]): TaskCommit[] {
  return commits.filter((commit) => {
    return commit.task === undefined && !commit.merge
  })
}
