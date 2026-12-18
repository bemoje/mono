/**
 * The Tasks list as rows: the open tasks, then those closed this week, each group the newest first. Each
 * row is one task of the site's data with the words of its columns. Pure: the same facts and time give the same rows.
 */
import type { Mark } from './look'
import type { SiteFacts } from '../../../src/server/siteFacts'
import type { SiteTask } from '../../../src/server/siteFacts'
import type { TaskPlace } from './workNames'
import type { Tone } from './look'
import { countOf } from './countOf'
import { workAgentState } from './workLook'
import { workLook } from './workLook'
import { workOrTaskNameOf } from './workNames'

export type TaskGroup = 'open' | 'closed'

/** The groups of the Tasks list, in the order the list shows them and the keys move through them. */
export const TASK_GROUPS: readonly { readonly id: TaskGroup; readonly title: string; readonly note?: string }[] = [
  { id: 'open', title: 'Open', note: 'the newest news first' },
  { id: 'closed', title: 'Closed this week', note: 'the last closed first' },
]

export type TaskRow = {
  /** What the address and the aria ids go by, and `y` copies: `t-3`. */
  readonly name: TaskPlace
  readonly group: TaskGroup
  readonly tone: Tone
  readonly mark: Mark
  readonly pill: string
  readonly title: string
  /** Its commits, in words; none when it has none. */
  readonly commits: string
  /** The time its last column counts from: the last news, or the close. */
  readonly at: string
  /** A closed task is shown dim. */
  readonly isDim: boolean
  readonly task: SiteTask
}

function taskRow(task: SiteTask, now: number): TaskRow {
  const { pill, tone, mark } = workLook(task, workAgentState(task, now), undefined)
  return {
    // The name of a task is `t-` and its number
    name: workOrTaskNameOf(task) as TaskPlace,
    group: task.closed ? 'closed' : 'open',
    tone,
    mark,
    pill,
    title: task.title,
    commits: task.commits.length > 0 ? countOf(task.commits.length, 'commit') : '',
    at: task.closed?.at ?? task.newsAt,
    isDim: task.closed !== undefined,
    task,
  }
}

/** Newest first. */
function byNewest(a: TaskRow, b: TaskRow): number {
  return b.at.localeCompare(a.at) || b.task.number - a.task.number
}

/**
 * Every row of the Tasks list, in the order of its groups (`TASK_GROUPS`).
 *
 * @param now - Milliseconds since the epoch.
 */
export function taskRows(facts: SiteFacts, now: number): TaskRow[] {
  const rows = facts.tasks.map((task) => {
    return taskRow(task, now)
  })
  return TASK_GROUPS.flatMap((group) => {
    return rows
      .filter((row) => {
        return row.group === group.id
      })
      .sort(byNewest)
  })
}

/** The names of every row of the Tasks list: what the address may select. */
export function taskRowNames(facts: SiteFacts): string[] {
  // The names are of the things, not of the time: any time gives them
  return taskRows(facts, 0).map((row) => {
    return row.name
  })
}
